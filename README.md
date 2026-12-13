# YarnOS · Phase 1.3.2

Business dashboard with account and device management. English, हिन्दी and मराठी are available on the sign-in screen and after login. The Sample data tab contains fictional production. Machine floor totals come from your saved configuration. Packing, payroll, cross-device offline sync and backups are later milestones.

## Factory setup in the offline preview

1. Sign in as owner, select Factory and name U01 and U02. Add other units and purchasing companies as needed. Unit codes remain stable.
2. Select a unit, starting number, count and spindles per machine. A batch containing a duplicate number is rejected together. Each new machine starts with two idle motors.
3. Select Edit on a machine. Set individual statuses, confidential quality codes, TPM and direction. Copy A to B when both settings match. Save the machine. A running motor requires a code and positive TPM.
4. Machine floor displays saved spindle and motor counts by unit. These are manually entered states. Choose Sample data to view the fictional production chart. Accounts can be assigned to newly created units.
5. Use the same HTML path and browser profile to retain previously saved preview accounts. Temporary preview mode loses its data on reload.

Factory editing is currently device-local for the standalone web preview and Android asset. The shared PostgreSQL API covers accounts only. The theme button switches light and dark styles.

## Run inside VS Code

Open the project folder. In Explorer, right-click **web/public/YarnOS.html** and select **Open in Integrated Browser**. This standalone page includes the interface, sample dashboard and local account demo. Use the same file path and browser storage for subsequent sign-ins. If the page says Temporary preview, accounts last only for this tab.

On Windows you can also press **F5** and choose **YarnOS · Offline preview**. This opens a separate Edge profile for this project. Choose one method consistently as each browser has its own test accounts. For testing only. Shared account data requires the server setup below.

## Windows 11 local workspace

Use a normal Windows PowerShell terminal, Git for Windows, .NET SDK 10 and Docker Desktop running Linux containers with Compose v2. The first start needs internet to clone this private repo and restore packages and the PostgreSQL image. The included web interface is served directly by ASP.NET. The separate React design host and Android build tools are optional.

From an existing checkout run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\Start-YarnOS.ps1
```

The same launcher downloaded on its own clones the private repository to the current user's YarnOS folder. Use `-ProjectPath "D:\YarnOS"` for another location. Use `-CheckOnly` to check prerequisites. An existing checkout is used as-is. To update clean main checkouts, stop the server and run `git pull --ff-only` from the project directory.

1. Trust the .NET development certificate for localhost when prompted. The script starts the dedicated yarnos-local Compose project, initializes missing tables, and seeds U01 and U02 only if no units exist.
2. Wait for the account service check. Open https://localhost:7289 and use the private setup key shown in the terminal to create the first owner. A new key is generated on each start before registration. Use the same regular browser profile for later owner sign-ins.
3. Keep the window open. Stop the website with Ctrl+C. To stop PostgreSQL too, rerun the launcher with `-Stop`. Restart the same way as step 1. Data lives in Docker volume yarnos-local_data. Preserve this volume and the Windows-user-protected password file under %LOCALAPPDATA%\YarnOS. The volume is not a backup.
4. Check server.log and server-error.log in that folder if startup fails. Local ports 7289 and 55432 must be free. Avoid sharing credentials, setup keys or connection strings. For account tests use the HTTPS root, since opening a standalone HTML file uses a separate local store.

The PC workspace is loopback-only. Existing HTML test accounts remain in that browser's storage. The Android preview is an independent build and uses local data. Remote access and device sync are pending.

## Try the single-device preview

Download [YarnOS.html](web/public/YarnOS.html) and open the saved file in a regular Chrome or Edge profile. Keep the same file path and browser profile. The local demo uses browser storage, has two example units, and is intended for fictitious credentials only. Anyone who controls local browser storage can change this demonstration. Clearing site data removes local accounts. It never sends local accounts to a server.

1. Create the owner with a username such as owner01, a test password of at least ten characters and a device name.
2. Under Accounts create a helper or worker and select U01 or U02. Sign out.
3. Sign in immediately as the helper or worker to verify the unit-only screen. Switch language. Return as owner to inspect Activity, revoke a device or deactivate the account.

In the offline demo each user has one device record on that installation. A device name is a label. The downloaded file, Android package and Vite preview each have independent local data.

## Shared web pilot

Use .NET 10 and an empty PostgreSQL development database. Apply database/001_units.sql and database/002_access.sql in order once. For a test unit run:

```sql
INSERT INTO yarnos.unit(code,name) VALUES ('U01','Test unit');
```

Configure ConnectionStrings__YarnOS and a random private YARNOS_SETUP bootstrap key through the server environment. Use a protected database connection. With a trusted development certificate run `dotnet run --project backend --urls https://localhost:7289` and open the HTTPS root. This host serves the shared HTML and API together. Remove the setup key from the environment after first registration. Keep a second approved owner browser profile before clearing cookies. Owner recovery is pending. Deploy only as a test workspace.

Owner-created helpers and workers sign in directly after password verification, including existing pending registrations. New owner browsers require approval. Devices are recorded per account and browser. Explicit revocations stay in effect until restored under Devices. Disable an account to block it across browsers. The API checks account, role and device on every authenticated request. Sessions expire after 30 minutes. The Activity screen shows the latest 100 events. Shared login needs a reachable server. The local preview and shared mode never merge credentials.

## Builds

- Web preview uses Node 22.12+ in web/. Run `npm install`, then `npm run dev`. Use `npm run build` to build. To run browser checks, install Playwright and Chromium as shown in the workflow, then execute `node check-preview.mjs`.
- Android uses JDK 17, SDK 35 and Gradle 8.11.1 in android/. Run `gradle assembleDebug`. The Compose shell serves the bundled offline demo through WebViewAssetLoader. Stable signing and server enrolment on Android are pending.
- GitHub Actions builds the projects, runs web checks and exercises the HTTPS account API on a disposable database. The backend test is only for the isolated CI environment.

[Business rules](YarnOS-Phase-0.md) · [Sample dashboard](docs/preview.md)
