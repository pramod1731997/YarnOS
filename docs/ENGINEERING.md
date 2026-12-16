## Maintaining this project

The browser loads plain JavaScript in the order specified in [YarnOS.html](../web/public/YarnOS.html). The local server serves the same interface and runs shared business rules. The service worker caches the application files. Posted server records live in SQLite. Pending staff entries remain on the originating device until accepted.

| Change | Files |
| --- | --- |
| Navigation and layout | [app.js](../web/public/assets/js/app.js), [factory.css](../web/public/assets/css/factory.css), [illustrations.js](../web/public/assets/js/illustrations.js) |
| Yarn flow, floor and weighing | [dashboard.js](../web/public/assets/js/dashboard.js), [machines.js](../web/public/assets/js/machines.js), [weighing.js](../web/public/assets/js/weighing.js) |
| Business rules | [mill.js](../web/public/assets/js/mill.js), [payroll.js](../web/public/assets/js/payroll.js), [workers.js](../web/public/assets/js/workers.js), [factory.js](../web/public/assets/js/factory.js) |
| Forms, reports and labels | [workspace.js](../web/public/assets/js/workspace.js), [reports.js](../web/public/assets/js/reports.js), [labels.js](../web/public/assets/js/labels.js) |
| Offline and server | [sync.js](../web/public/assets/js/sync.js), [sw.js](../web/public/sw.js), [start.mjs](../server/start.mjs), [store.mjs](../server/store.mjs) |

When adding an asset, update the HTML and the service worker's file list. Bump the cache version for interface changes. Check all three languages and both access levels. Keep live databases, backups, exported reports, passwords and certificates outside Git. This release uses local tests. The archived workflow under legacy does not run on GitHub.

## Release checks

Run Test-YarnOS.cmd with Node 24. Tests use temporary records and a separate database. They cover simulated account permissions, offline retries, business calculations, screen templates, real local HTTP requests and encrypted recovery. These do not exercise Windows GUI events, printer drivers, the actual scanner, a native Android build or the factory Wi-Fi.

* web/public contains the active interface, language packs, domain logic and service worker.
* server contains the local API and database/backup code. No third-party runtime packages are installed.
* tests contains repeatable checks. docs contains setup and operating notes.
* android contains an optional older Android WebView wrapper for local preview only. Use the browser website on managed tablets for the shared workflows.
* legacy contains the previous project sources and design for reference. The former .NET/Docker backend, build workflow and sample web host belong to that earlier edition. They are outside the active startup path.

## Storage and recovery

The shared server uses [typed SQLite tables](../server/schema.mjs) with bound values, WAL, NORMAL synchronization and foreign keys. A unique operations index protects event IDs and replay keys. Master records and their ordered histories are stored separately. Extra fields preserve older record variants. SQLite commits changed records in one immediate transaction. The domain logic uses an in-memory workspace and immutable ledger entries, so measure working memory and report rendering with representative data. Use a single server per workspace.

The upgrade verifies reconstructed records before dropping the legacy table. The separate .v30.bak copy is a plaintext SQLite database. Protect it as carefully as the live file. The portable .yos format encrypts logical records. A restored server requires a new staff login to register sync credentials again.

## Running checks

From the repository root, run the commands below with Node 24. Tests create temporary databases. Use a separate terminal for the optional sustained run.

```powershell
node --test tests/*.mjs tests/*.cjs
$env:YARNOS_SOAK_SECONDS = '2100'
node --test tests/soak.mjs
Remove-Item Env:YARNOS_SOAK_SECONDS
```

- The storage benchmark writes 10,000 individual carton and audit records and samples an indexed weight and wage report every 100 inserts. It asserts a 99th percentile under 50 ms for each operation. It does not measure network or page rendering latency.
- The HTTP run performs real packing requests and replays. It independently checks unique serials, total grams, wages in paise, database integrity and a restored backup. Runs longer than 1,803 seconds verify actual interactive session expiry. The server's live JavaScript contexts are sampled to detect memory retention.
- Browser tests use simulated controls and Web Crypto. Test a managed browser on the factory network with a real scale, label printer and scanner before rollout. Check print output at actual size, including the longest serial and pending slip.

The active release has no cloud deployment, automatic bank transfers or tax filing.
