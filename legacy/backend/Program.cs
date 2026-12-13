using Microsoft.Extensions.FileProviders;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHealthChecks();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = 429;
    options.AddFixedWindowLimiter("login", limit =>
    {
        limit.Window = TimeSpan.FromMinutes(1);
        limit.PermitLimit = 30;
    });
});
var app = builder.Build();
app.UseHttpsRedirection();
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(Path.Combine(AppContext.BaseDirectory, "assets")),
    RequestPath = "/assets"
});
app.UseRateLimiter();
app.MapHealthChecks("/health");
app.MapGet("/", () => Results.File(Path.Combine(AppContext.BaseDirectory, "YarnOS.html"), "text/html; charset=utf-8"));
var connection = builder.Configuration.GetConnectionString("YarnOS");
if (!string.IsNullOrWhiteSpace(connection))
{
    var database = NpgsqlDataSource.Create(connection);
    app.Lifetime.ApplicationStopped.Register(database.Dispose);
    app.MapPost("/access", (HttpContext context, Request input) =>
        Access.Handle(context, input, database, builder.Configuration["YARNOS_SETUP"]))
        .RequireRateLimiting("login");
}
app.Run();

record Request(string Action, string Login = "", string Password = "", string Label = "",
    string Language = "en", string Role = "", string Unit = "", string Target = "", string Setup = "");

static class Access
{
    static readonly PasswordHasher<string> Passwords = new();
    static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
    static string Secret() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));

    public static async Task<IResult> Handle(HttpContext http, Request input, NpgsqlDataSource database, string? setup)
    {
        http.Response.Headers.CacheControl = "no-store";
        if (!http.Request.IsHttps || http.Request.Headers["X-YarnOS"] != "1")
            return Results.StatusCode(403);

        await using var db = await database.OpenConnectionAsync();
        await using var tx = await db.BeginTransactionAsync();
        NpgsqlCommand Command(string sql, params string[] values)
        {
            var command = new NpgsqlCommand(sql, db, tx);
            foreach (var value in values) command.Parameters.AddWithValue(value);
            return command;
        }
        async Task<int> Write(string sql, params string[] values)
        {
            await using var command = Command(sql, values);
            return await command.ExecuteNonQueryAsync();
        }
        async Task<string?> Read(string sql, params string[] values)
        {
            await using var command = Command(sql, values);
            return await command.ExecuteScalarAsync() as string;
        }
        // Serialize approval, revocation and account changes across owner sessions.
        await Write("SELECT pg_advisory_xact_lock(719321)");
        var actor = (input.Login ?? "").Trim().ToLowerInvariant();
        var label = (input.Label ?? "").Trim();
        var action = input.Action;
        var target = input.Target ?? "";
        var lang = input.Language;
        var key = http.Request.Cookies["device"] ?? Secret();
        var token = Hash(http.Request.Cookies["session"] ?? "");
        var cookie = new CookieOptions { Secure = true, HttpOnly = true, SameSite = SameSiteMode.Strict, Path = "/" };
        var ownerExists = await Read("SELECT login FROM yarnos.account WHERE role='owner'") != null;
        if (action == "init") return Results.Json(new { ownerExists });

        async Task<IResult> Finish(string result, string subject = "")
        {
            await Write("INSERT INTO yarnos.access_log(actor,action,target,device) VALUES ($1,$2,$3,$4)",
                actor, result, subject, label);
            await tx.CommitAsync();
            return Results.Json(new { result });
        }
        static IResult Error(string result) => Results.Json(new { result });
        if (lang is not ("en" or "hi" or "mr")) return Error("invalid");
        if (action is "setup" or "login" or "add")
        {
            if (!Regex.IsMatch(actor, "^[a-z0-9._-]{3,40}$") ||
                input.Password is not { Length: >= 10 and <= 128 }) return Error("invalid");
        }
        if (action is "setup" or "login")
        {
            if (label.Length is < 1 or > 48) return Error("invalid");
            if (action == "setup")
            {
                if (ownerExists || string.IsNullOrWhiteSpace(setup) || setup != input.Setup)
                    return Error("denied");
                await Write("INSERT INTO yarnos.account(login,password_hash,role,language) VALUES($1,$2,'owner',$3)",
                    actor, Passwords.HashPassword(actor, input.Password), lang);
            }
            else
            {
                var hash = await Read("SELECT password_hash FROM yarnos.account WHERE login=$1 AND enabled", actor);
                if (hash == null || Passwords.VerifyHashedPassword(actor, hash, input.Password) == PasswordVerificationResult.Failed)
                    return await Finish("denied");
            }
            cookie.MaxAge = TimeSpan.FromDays(365);
            http.Response.Cookies.Append("device", key, cookie);
            var role = await Read("SELECT role FROM yarnos.account WHERE login=$1", actor);
            var autoApprove = action == "setup" || role is "helper" or "worker";
            var deviceId = await Read("""
                INSERT INTO yarnos.device AS existing(login,key_hash,label,state) VALUES($1,$2,$3,$4)
                ON CONFLICT(login,key_hash) DO UPDATE
                SET state = CASE WHEN existing.state='pending' THEN excluded.state ELSE existing.state END
                RETURNING id::text
                """, actor, Hash(key), label, autoApprove ? "approved" : "pending");
            var id = deviceId!;
            label = (await Read("SELECT label FROM yarnos.device WHERE id=$1::uuid", id))!;
            var state = await Read("SELECT state FROM yarnos.device WHERE id=$1::uuid", id);
            if (state != "approved") return await Finish(state!, id);
            var secret = Secret();
            await Write("DELETE FROM yarnos.login_session WHERE expires<=now() OR token_hash=$1", token);
            await Write("INSERT INTO yarnos.login_session VALUES($1,$2::uuid,now()+interval '30 minutes')", Hash(secret), id);
            cookie.MaxAge = TimeSpan.FromMinutes(30);
            http.Response.Cookies.Append("session", secret, cookie);
            return await Finish(action, id);
        }

        var device = await Read("""
            SELECT d.id::text FROM yarnos.login_session s JOIN yarnos.device d ON s.device_id=d.id
            JOIN yarnos.account a ON a.login=d.login
            WHERE s.token_hash=$1 AND d.key_hash=$2 AND s.expires>now() AND a.enabled AND d.state='approved'
            """, token, Hash(key));
        if (device == null) return Error("expired");
        actor = (await Read("SELECT login FROM yarnos.device WHERE id=$1::uuid", device))!;
        label = (await Read("SELECT label FROM yarnos.device WHERE id=$1::uuid", device))!;
        if (action == "logout")
        {
            await Write("DELETE FROM yarnos.login_session WHERE token_hash=$1", token);
            http.Response.Cookies.Delete("session", cookie);
            return await Finish("logout");
        }
        if (action == "language")
        {
            await Write("UPDATE yarnos.account SET language=$1 WHERE login=$2", lang, actor);
            return await Finish("language", lang);
        }
        var owner = await Read("SELECT role FROM yarnos.account WHERE login=$1", actor) == "owner";
        if (action == "view")
        {
            var view = await Read("""
                SELECT json_build_object('login',login,'role',role,'language',language,'unit',unit_code,
                    'device',$2::text)::text FROM yarnos.account WHERE login=$1
                """, actor, device);
            var units = owner ? await Read("SELECT json_agg(code ORDER BY code)::text FROM yarnos.unit") : null;
            var users = owner ? await Read("""
                SELECT json_agg(u ORDER BY login)::text FROM
                (SELECT login,role,unit_code AS unit,enabled FROM yarnos.account) u
                """) : null;
            var devices = owner ? await Read("""
                SELECT json_agg(d ORDER BY state DESC,label)::text FROM
                (SELECT id,login,label,state FROM yarnos.device) d
                """) : null;
            var logs = owner ? await Read("""
                SELECT json_agg(l ORDER BY id DESC)::text FROM
                (SELECT * FROM yarnos.access_log ORDER BY id DESC LIMIT 100) l
                """) : null;
            return Results.Content($"{{\"me\":{view},\"units\":{units ?? "[]"},\"users\":{users ?? "[]"},\"devices\":{devices ?? "[]"},\"logs\":{logs ?? "[]"}}}", "application/json");
        }
        if (!owner) return Error("denied");
        if (action == "add")
        {
            var login = input.Login.Trim().ToLowerInvariant();
            if (input.Role is not ("worker" or "helper") || string.IsNullOrEmpty(input.Unit) ||
                await Read("SELECT code FROM yarnos.unit WHERE code=$1", input.Unit) == null)
                return Error("invalid");
            var count = await Write("""
                INSERT INTO yarnos.account(login,password_hash,role,unit_code,language)
                VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING
                """, login, Passwords.HashPassword(login, input.Password), input.Role, input.Unit, lang);
            if (count == 0) return Error("duplicate");
            return await Finish(action, login);
        }
        if (action is "disable" or "enable")
        {
            if (await Write("UPDATE yarnos.account SET enabled=$1::boolean WHERE login=$2 AND role<>'owner'",
                (action == "enable").ToString(), target) == 0) return Error("invalid");
            await Write("DELETE FROM yarnos.login_session WHERE device_id IN (SELECT id FROM yarnos.device WHERE login=$1)", target);
            return await Finish(action, target);
        }
        if (action is "approve" or "revoke")
        {
            if (!Guid.TryParse(target, out var id) || id.ToString() == device) return Error("invalid");
            if (await Write("UPDATE yarnos.device SET state=$1 WHERE id=$2::uuid AND state<>$1",
                action == "approve" ? "approved" : "revoked", target) == 0) return Error("invalid");
            await Write("DELETE FROM yarnos.login_session WHERE device_id=$1::uuid", target);
            return await Finish(action, target);
        }
        return Error("invalid");
    }
}
