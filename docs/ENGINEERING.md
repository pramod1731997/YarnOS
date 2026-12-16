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

This build is intended for a supervised pilot. It stores a single workspace snapshot in SQLite, so check responsiveness and backup size with your actual volume before wider rollout. It has no cloud deployment, automatic bank transfers, tax filing, device-scale integration or dedicated heat-setting module.
