# YarnOS · Phase 1.2

Business dashboard with account and device management. English, हिन्दी and मराठी are available on the sign-in screen and after login. Production and machine figures are examples. Packing, payroll, cross-device offline sync and backups are later milestones.

## Try the single-device preview

Download [YarnOS.html](web/public/YarnOS.html) and open the saved file in a regular Chrome or Edge profile. Keep the same file path and browser profile. The local demo uses browser storage, has two example units, and is intended for fictitious credentials only. Anyone who controls local browser storage can change this demonstration. Clearing site data removes local accounts. It never sends local accounts to a server.

1. Create the owner with a username such as owner01, a test password of at least ten characters and a device name.
2. Under Accounts create a helper or worker and select U01 or U02. Sign out.
3. Attempt a staff sign-in to request device access. Sign in again as owner and approve the request under Devices.
4. Sign out and enter as staff to verify the unit-only screen. Switch language. Return as owner to inspect Activity, revoke a device or deactivate the account.

In the offline demo each user has one device record on that installation. A device name is a label. The downloaded file, Android package and Vite preview each have independent local data.

## Shared web pilot

Use .NET 10 and an empty PostgreSQL development database. Apply database/001_units.sql and database/002_access.sql in order once. For a test unit run:

```sql
INSERT INTO yarnos.unit(code,name) VALUES ('U01','Test unit');
```

Configure ConnectionStrings__YarnOS and a random private YARNOS_SETUP bootstrap key through the server environment. Use a protected database connection. With a trusted development certificate run `dotnet run --project backend --urls https://localhost:7289` and open the HTTPS root. This host serves the shared HTML and API together. Remove the setup key from the environment after first registration. Keep a second approved owner browser profile before clearing cookies. Owner recovery is pending. Deploy only as a test workspace.

A staff member signs in from a second browser against the same server to request approval. Each account/browser pair has a separate device record. Verify the requester before approval. The owner can approve or revoke requests under Devices. The API checks account, role and device on every authenticated request. Sessions expire after 30 minutes. The Activity screen shows the latest 100 events. Shared login needs a reachable server. The local preview and shared mode never merge credentials.

## Builds

- Web preview uses Node 22.12+ in web/. Run `npm install`, then `npm run dev`. Use `npm run build` to build. To run browser checks, install Playwright and Chromium as shown in the workflow, then execute `node check-preview.mjs`.
- Android uses JDK 17, SDK 35 and Gradle 8.11.1 in android/. Run `gradle assembleDebug`. The Compose shell serves the bundled offline demo through WebViewAssetLoader. Stable signing and server enrolment on Android are pending.
- GitHub Actions builds the projects, runs web checks and exercises the HTTPS account API on a disposable database. The backend test is only for the isolated CI environment.

[Business rules](YarnOS-Phase-0.md) · [Sample dashboard](docs/preview.md)
