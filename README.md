# YarnOS 3.0 · Factory Edition

A local-first web application for a TFO unit. Follow yarn from supplier invoice through twisting, packing and warping. Use the same carton record for inventory, barcode dispatch and eligible wages.

**For the first trial** open this folder in VS Code, press **F5** and choose **YarnOS · Single device**. Create the first owner and try a test purchase. For shared factory records, start the Node.js 24 server below. The active project needs no Docker, Azure, npm install or separate database.

**When the PC is off**, a prepared helper or worker device can queue packing entries for up to 24 hours from its last online login. The shared server must accept a carton before it receives a final serial or label. Owner reports, payroll and final clearance require the server in shared mode.

[Windows setup](#start-on-windows) · [Trial walkthrough](#first-production-trial) · [Page guide](#page-guide) · [Payroll](#payroll) · [Factory devices](#connect-a-factory-device) · [Backups](#backups) · [Troubleshooting](#troubleshooting) · [Checks](#release-checks)

## Start on Windows

**Upgrading from 1.4 or 2.5** — Close the old preview. Copy the old project folder somewhere safe. Back up your records first. Put the updated project files at the previous project path. Keep the original Edge profile. Opening a nested YarnOS folder or switching from F5 to a different browser can make old preview records appear missing. Browser data sits outside the project files.

| Goal | Steps | Storage |
| --- | --- | --- |
| Open the earlier preview data or try the screens | Open the folder containing this README in VS Code. Start **YarnOS · Single device** with F5. You can also open web/public/YarnOS.html directly for a separate test. | Local browser profile |
| Run a shared database on one Windows PC | Use Node.js 24. Double-click **Start-YarnOS.cmd** or choose **YarnOS · Shared server** in VS Code. Keep the window open. Browse to http://127.0.0.1:8787 and enter the first owner setup key printed in the terminal. | %USERPROFILE%\YarnOS-data\mill.sqlite |
| Let staff use company devices | Read [Factory Wi-Fi and recovery](docs/FACTORY.md). Configure a private address and a trusted TLS certificate. Use Start-Factory-LAN.cmd after first owner setup. | Same server plus a device-local queue |

**Choose one source of records.** Browser mode and server mode are separate. To move old records into an empty server, first export an encrypted backup in the single-device Backup tab. Use Import-Offline.ps1 as described in the factory guide *before* creating a new server owner. Keep a copy of the export. A plain project ZIP does not contain your business data.

The server uses Node's built-in SQLite module. To check the local runtime, type `node --version` in the VS Code terminal. If needed, get Node 24 from [Node.js](https://nodejs.org/). Restart VS Code after installation.

## First production trial

1. **Factory** — Name U01 and U02, add each purchasing company, then add machines per unit. Enter the real date each batch came into service for engineer costs. Each machine has two motors.
2. **Yarn & rates** — Create a confidential code such as Q01 and enter the empty tube weight in kg. Add a per-kg rate with quality, TPM, direction and effective date. Use the actual internal code on both the machine and rate.
3. **Machine floor** — Edit each motor. Set it to Running, select the code and set the twist and direction.
4. **Accounts** — Create the unit helper and any worker logins that need entry access. Owner-created accounts can sign in immediately. Keep the owner's credentials on owner-controlled devices.
5. **Workforce** — Add each person with their joining date and payment terms. Link individual worker logins when applicable. Assign regular workers to each motor. An unlinked worker login gets no packing stations. A helper can enter for the assigned unit. The document checkboxes record offline verification only.
6. **Purchases** — Add a supplier and enter one landed amount per invoice line. Include taxes, discount and freight in that amount. Use a unique invoice and line/lot reference. Record part or full payment. For existing stock enter opening raw kg and its value.
7. **Inventory** — Use Issue to TFO. The same quality is physically pooled within a unit. Issued yarn supplies the waiting/TFO balance. Transfers leave the source on dispatch and join destination stock on receipt. Partial receipts remain in transit.
8. **Weighing desk** — Select the displayed motor and worker colour. Use both motors only when the worker, quality, twist and direction match. The default is 15 cones. Enter actual gross and empty carton kg. At 16.000 kg gross, 0.700 kg tare and 15 tubes of 0.020 kg each, expect **15.000 kg net**. Print the label from Latest cartons after saving.
9. **Inventory** — Allocate a finished carton to one company at any point while the year is open. A carton can contain input from multiple purchasing companies. Allocation never adjusts supplier purchases or payroll. Reallocate using the serial and reason. Unassigned production appears separately.
10. **Warping** — Scan the barcode, confirm the receiving machine and consuming company, then submit. Blank kg sends the full remaining carton. Use a dispatch reference for a partial return. Record usage and verify actual balance by machine and quality near the last Friday. Use the actual count date and intended month.
11. **Payroll, Unit costs, Maintenance, Reports and Alerts** — See [Operating rules](docs/RULES.md). Compare a full trial period with the paper registers before relying on a payslip.

## Page guide

Use the left navigation on a PC or the menu button on a small screen. Switch between English, हिन्दी and मराठी in the header. Light and dark preferences are local to the browser. Refresh to see other devices' newly posted work.

| Page | What to do |
| --- | --- |
| Yarn flow | Select unit and quality, then open a stage from the illustrated stock flow. Warping shows all units for the selected quality. Review today's packed kg, carton count, running motors and alerts. |
| Machine floor | Filter by unit. Check motor A and B, current operator and today's machine kg. Select an eligible motor to start packing or use Edit for its settings. |
| Weighing desk | Use a shortcut or full station list. Select a number field before touching the keypad. Save only after checking live net kg. Open a receipt to preview and print a label. Owners also control numbering and voids. |
| Inventory | Issue pooled yarn, record loss, send and receive transfers, allocate finished production, or record an external sale. |
| Warping | Scan a serial, dispatch, return, record consumption and reconcile physical counts. |
| Purchases | Set up suppliers, opening stock, invoices and payments. Review the unpaid part of each bill. |
| Yarn & rates | Set tube weight, low stock threshold and effective piece rates. |
| Workforce | Maintain employment history, colour, unit, pay basis, account links, motor assignments and temporary cover. For three machines, assign A and B of machine 1 plus A of machine 2 to the first worker. Assign the remaining three motors to the second. |
| Payroll | Preview a pay period, record absences and advances, settle exit batches, post slips, preview printing and record payments. |
| Unit costs | Enter total meter kWh, bill value and TFO share percentage for each unit. Record electricity payments, other expenses and packing materials. |
| Maintenance | Open a repair against the machine and motor. Record the next service date, downtime and additional completion cost. |
| Reports | Choose dates, compare company purchases with allocated output, check costs per kg, print or export. |
| Alerts | Check action items before posting pay or resetting a series. |
| Factory | Maintain units, companies and machine batches. Machine numbers can restart in each unit. |
| Accounts | Create, disable or enable helper and worker logins. An employee profile alone does not create a login. |
| Devices | Review device access and revoke a device when it leaves service. Recover pending cartons first. |
| Activity | Review recorded actions with actor, device, time and target where available. |
| Backup | Export a password-protected local workspace or check shared backup status and request an immediate copy. |

### Who can enter what

The first owner sets up the workspace. There is no public sign-up after that. Use individual usernames and meaningful device names, such as U01-Tablet. A helper sees eligible stations in their unit. A linked worker sees their assigned stations. Both enter cartons and can access recent receipts from their own entries. Owner-only pages and financial records stay out of the staff view. Use the shared server to enforce these permissions. Anyone controlling a single-device test profile can access its underlying browser data.

## What is measured

All business dates follow India time. Weight is recorded to 0.001 kg, and amounts are in rupees with two decimals. Saved weights use integer grams, and amounts use paise. Entry timestamps are separate from packing dates. Historical rates are stored with carton wages.

Raw receipts go to one unit's common quality pool regardless of purchasing company. Issue the actual kg to TFO first. On-machine, waiting and in-house heating yarn share the WIP bucket. Packing immediately after heating reduces WIP by the carton net weight. Values move at the pool's weighted average when posted. The system has no separate heat-setting register. Enter earlier receipts, issues and transfers before later movements. A delayed carton can be posted against enough dated WIP in an open pay period. Never manufacture a purchase or change ownership solely to make an excess warning disappear.

Stock transfers have separate send and receive steps. In-transit kg is shown separately. Record measured losses in the wastage form. The packing-material register is manual. Record its expense once on purchase and enter zero expense when using those same items. Avoid double-counting repair costs across opening and completion.

## Packing and labels

* A valid station requires a registered quality, running motor and active worker assigned in its unit. Both motors share the machine sequence. Combining A and B requires the same operator, quality, TPM and direction. Worker colours can repeat in separate units. A worker login must be linked to that individual.
* Use an opaque quality code. Serial format is unit-quality-machine-YYMM-counter. One shared server allocates the sequence by unit, quality, machine and approved numbering month. Supplier, company, motor and lot do not split it. The initial month is the current posting month. At month change continue the old series until all device queues have been checked and the owner confirms reset in Weighing desk. The packing date continues to determine pay.
* A new packing entry always gets a fresh serial, including a reused box. Remove the old sticker. Reprint uses the existing serial and logs the request. Void only an unused carton before payroll, then re-enter it correctly. A voided serial stays retired.
* Use a 100 × 75 mm label and a Code 128 scanner in keyboard mode. Print at actual size with browser headers and footers off. Check date, serial, twist, cones, gross, net and scan result. Supplier, owner company, worker, costs and rates are omitted. Test your actual printer, especially long serials.
* Warping dispatch accepts the barcode as keyboard input. Enter the actual consuming company independently. A partial return retains the original carton and never pays wages again. Booked consumption draws down the oldest dispatch first. Count adjustments can create a difference against book stock. Monthly estimated use includes recorded consumption less the signed count variance. It can include unknown losses. A positive unexplained surplus is not attached to an invented serial.
* The last-Friday reminder starts two days early. The count is recorded against the intended month with the real date. Check the first count against physical opening stock. The count is one per machine/quality/month. Enter transactions chronologically.

## Payroll

1. Employee profiles are separate from logins. A helper has fixed pay. The engineer can cover many units at a default ₹1,500 per machine monthly. New machines accrue from their service date. Earlier 1.4 machines lack that date and are counted for the entire period. Engineer cost is prorated by calendar days. End temporary cover before releasing motors. Release assignments before transferring or marking someone permanently left.
2. The regular period selector takes the final day of the period. October 1–15 pays October 26. October 16–31 pays November 11. A carton packed November 2 belongs to the November 26 payday. Piece pay uses eligible net kg × the matching effective quality, TPM and direction rate, rounded to paise per carton. Missing rates block payable cartons.
3. Fixed pay assumes half the monthly amount per complete half-month. Partial periods use the actual length of that half. Only recorded absences deduct monthly pay divided by 30, rounded per day. On-leave status alone does not post absence days. Piece pay has no absence deduction.
4. On the 1st or 16th, edit the worker and change the basis to packed net kg. Enter owner-approved on-machine and off-machine net kg, including all pre-changeover waiting material exactly once. Keep those cones tagged. At packing select the matching batch and covered kg. Blank covered kg with a selected batch covers the whole carton. The open balance carries forward. Ordinary packing without that batch pays normally. The system cannot detect an untagged physical batch.
5. For departure, reconcile queued cartons and release the motors. Mark the worker permanently left using the actual date. For a piece-paid worker use Approve exit batch for each distinct pre-weighed batch. Enter its machine, motor, specification, departure date, unique reference and approved net kg excluding previously fixed-covered or already-paid yarn. The entry uses the rate on that date. Use Final clearance from the first unpaid day to departure. The app checks for gaps. Previously posted unpaid slips are shown separately and must be paid against their original references.
6. When the yarn is packed later, the owner chooses the exit batch in Weighing desk. It posts actual inventory with zero new wages. Use Close weighed batch after all its cartons are recorded. A difference stays in the batch reconciliation. Closing a batch ends further tagging. Do not close one with cones still waiting.
7. Record advances separately and choose actual recovery at each posting. A payslip records earnings. Record the money paid separately using Record salary payment. Part payments leave a balance. Posted periods block ordinary late cartons and overlapping slips. Check pending devices before confirming. General reversal of a posted payslip is not provided.

## Reports, controls and limitations

* Reports default to April 1 through today. Apply other dates to export the visible tables as CSV or print. The company comparison uses invoice kg in the range and the latest output allocation for the packing date. Opening stock is separate. Negative differences are warnings. Physical pooled source and finished-company assignment are different records.
* Unit processing cost includes posted earnings, the TFO percentage of the electricity bill, repairs and other posted unit expenses. Wages use the pay-period end date and ignore cash payment timing and advance recoveries. Electricity includes the full allocated bill for each bill month touched by the range. Prefer complete months. With raw yarn adds the recorded value of packed WIP. The result stays provisional until every cost and pay run has been posted.
* Alerts are inside the app. Refresh to update. They include low stock, supplier and electricity dues, payroll, repairs, overdue counts, numbering, unassigned cartons, transfers and backup age. There are no SMS or push messages.
* Review each device queue, stock, company attribution, pay, dues and transfers before locking a completed April–March financial year. The lock blocks new dated ledger entries. Reopening requires a reason. This is an operational register, not a statutory closing system or tax-invoicing package. Owner activity shows the latest 500 events. The stored history retains previous entries.
* This pilot has no full accounting journal or universal undo. Use trial records first. Verify the actual Wi-Fi outage workflow, payout calculations, restore, label scan and daily volume before making it the only record.

## Acceptance trial

- [ ] Register two companies, two units and at least three machines with different motor settings.
- [ ] Assign two workers across the six motors and check one temporary replacement.
- [ ] Record a purchase, part payment, transfer, TFO issue and carton. Match physical net weight independently.
- [ ] Switch off the PC after preparing a helper device. Queue an entry, restart the PC, sign in again and confirm exactly one final receipt.
- [ ] Print and scan a test label. Dispatch, return part of it, compare the physical count and confirm wages were unaffected.
- [ ] Compare one complete fixed and piece period, advance recovery, changeover and departure against your handwritten payroll.
- [ ] Verify an encrypted restore in a separate folder, including the latest movements.

## One PC

Use Node.js 24 with Start-YarnOS.cmd. Only the PC running the server can access the default address. Close the window to stop it. Data stays in the Windows user's YarnOS-data folder. Run all launchers as the same regular Windows user. Use the same data folder if switching between PC and LAN mode. Do not run two servers on the same database.

### Move an existing single-device workspace

1. Start the updated project using the same F5 configuration as before. Check that the expected accounts and machines are visible. In Backup choose a new password of at least 12 characters and download the encrypted JSON. Keep the password separately.
2. Stop the server. In a PowerShell terminal opened at the project folder, run the command below using your actual path. The password prompt hides input.
3. Start the server and sign in with the imported owner account. Compare accounts, machines and balances. After migration use only the server for new production entries.

```powershell
.\Import-Offline.ps1 -File "$env:USERPROFILE\Downloads\YarnOS-2026-12-13.json"
```

Import refuses to overwrite an existing workspace. Use an empty YARNOS_DATA directory for a separate recovery trial. Keep the previous folder until all records have been checked.

## Connect a factory device

The LAN launcher needs HTTPS. It requires a certificate for the factory hostname or private IP which is already trusted on the devices and the corresponding private key. Have the person managing your network prepare these. The project contains no private key. Never distribute the private key or the backup recovery key to tablets. Keep router port forwarding off.

1. Reserve a stable private IP for the PC on the factory Wi-Fi. Create the owner using the PC launcher first, then stop that server.
2. Put the PEM certificate chain in %USERPROFILE%\YarnOS-data\factory-cert.pem and the matching unencrypted private key in factory-key.pem in that same restricted folder. YARNOS_CERT and YARNOS_KEY can override these paths. Restrict Windows file permissions to the server account.
3. Run the following from PowerShell with your PC's private address. Allow port 8787 only from the intended factory network. The server does not change your firewall or router.

```powershell
$env:YARNOS_HOST = '192.168.1.20'
.\Start-Factory-LAN.cmd
```

4. Open the matching trusted URL on the PC and staff devices, for example https://factory.example.local:8787 if the certificate and private DNS use that name. Do not bypass certificate warnings. Use a normal browser profile. Install the site from the browser if offered.
5. Sign in to each company device as its helper or assigned worker. Confirm the correct motors appear. Reload once online, then test with Wi-Fi disconnected, using a test carton. A cached sign-in works with the same username and password for up to 24 hours from an online login. Sessions expire after approximately 30 minutes. A device must have loaded the app, successfully signed in and retained its site data before offline use.
6. Switch Wi-Fi back on and ensure the PC is running. If the server session expired, sign in online. Use Sync now. Check the receipt, carton number and stock on the owner PC. Repeated submissions using the same queued operation ID are deduplicated. A second manually entered carton has a new ID.
7. Only packing works offline on a staff device. It records a local queue. The final number and printable barcode are issued after server acceptance. Physically separate pending cartons and match them to the recorded order, motor and gross weight. Do not dispatch unlabelled cartons. Do not clear site storage or reset the device until the queue is empty.
8. Correct stock, missing rates or assignments before retrying rejected entries. For an unrecoverable rejection, export the rejected record to the owner and confirm the download before removing it from the queue. Check the server before any manual re-entry. The rejection export is JSON containing production data. Keep it private. There is no automatic re-assignment of disputed production.

The local server provides no remote internet access. Staff can continue entering without the owner present. A live remote owner dashboard when the PC is off requires an always-on host. Workplaces on different networks need a private connection to the same host. Never put multiple independent databases into production for one numbering series.

## Backups

The shared server creates a verified encrypted copy at owner setup and after the India calendar day changes. It catches up on the next start if powered off. It also has a Backup now button and a Backup-Now.cmd launcher. Files are AES-256-GCM encrypted. The database itself, local browser workspace and pending packing drafts are not encrypted by this backup feature. Use managed devices, restricted Windows accounts and full-disk protection. A local browser profile cannot provide server-grade access separation.

Default locations under %USERPROFILE%\YarnOS-data

* mill.sqlite holds the live records. Do not manually copy a running database as a backup.
* backups contains the .yos files. Copies accumulate until you remove them manually.
* recovery.key is essential for .yos recovery. Save a separate protected copy away from the factory PC. Do not store the only copy beside the backups.
* setup.txt holds the initial owner setup key, which is only accepted for an empty workspace.

To store copies on another drive, set YARNOS_BACKUPS before launching the server. Use the same setting with Backup-Now.cmd. The app does not create a cloud copy. A backup on the same disk cannot protect against disk failure. Check Backup after each night and copy a verified file to another protected disk. Only posted records are backed up.

```powershell
$env:YARNOS_BACKUPS = 'D:\YarnOS-nightly'
.\Start-YarnOS.cmd
```

### Restore drill

Stop the server. Use a fresh PowerShell terminal in the project folder. Supply the real copy and key paths. Recovery refuses a non-empty workspace. The example uses a separate folder and port.

```powershell
$env:YARNOS_DATA = "$env:USERPROFILE\YarnOS-recovery-test"
$env:YARNOS_PORT = '8788'
node server/start.mjs restore "D:\YarnOS-nightly\your-file.yos" "E:\Protected\recovery.key"
.\Start-YarnOS.cmd
```

Verify staff, carton counts, supplier dues, payroll, last transactions and activity. The recovered database will use a new key for subsequent backups if its new directory lacks recovery.key. Preserve both keys for their corresponding generations. After a test close the terminal to remove its temporary environment variables. Never mix recovered and current carton series.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Sign in appears instead of owner setup | The current workspace already has an owner. Check the browser profile, URL and data folder before starting another workspace. Use Accounts for additional logins. |
| Page stays on Loading | Keep the entire web/public directory together. Use Edge on the PC or the trusted server URL on a tablet. Opening only the HTML attachment in a phone file manager can lose the scripts. |
| Old layout after updating | Sync pending entries first. Restart the server, close other tabs and reload twice online at the same URL. Avoid clearing site data. |
| A station is missing | Check unit, linked login, worker status, dated assignment, registered quality and running motor. Check the full station list beyond the first three shortcuts. |
| Save is blocked | Enter gross and actual tare including a zero if appropriate. Check cone count, tube kg, dated WIP, rate, assignment and payroll lock. |
| No final serial | Check pending entries on the original device. Reconnect to the same server and sign in again. Check receipts before entering a carton again. |
| Shared site is unreachable | Check the server window, private IP, port, trusted certificate and network. A phone's loopback address points to the phone itself. |
| Server appears empty after an update | Stop and verify the Windows user and YARNOS_DATA path. Keep the previous data folder and recovery key safe. |

## Maintaining this project

The browser loads plain JavaScript in the order specified in [YarnOS.html](web/public/YarnOS.html). The local server serves the same interface and runs shared business rules. The service worker caches the application files. Posted server records live in SQLite. Pending staff entries remain on the originating device until accepted.

| Change | Files |
| --- | --- |
| Navigation and layout | [app.js](web/public/assets/js/app.js), [factory.css](web/public/assets/css/factory.css), [illustrations.js](web/public/assets/js/illustrations.js) |
| Yarn flow, floor and weighing | [dashboard.js](web/public/assets/js/dashboard.js), [machines.js](web/public/assets/js/machines.js), [weighing.js](web/public/assets/js/weighing.js) |
| Business rules | [mill.js](web/public/assets/js/mill.js), [payroll.js](web/public/assets/js/payroll.js), [workers.js](web/public/assets/js/workers.js), [factory.js](web/public/assets/js/factory.js) |
| Forms, reports and labels | [workspace.js](web/public/assets/js/workspace.js), [reports.js](web/public/assets/js/reports.js), [labels.js](web/public/assets/js/labels.js) |
| Offline and server | [sync.js](web/public/assets/js/sync.js), [sw.js](web/public/sw.js), [start.mjs](server/start.mjs), [store.mjs](server/store.mjs) |

When adding an asset, update the HTML and the service worker's file list. Bump the cache version for interface changes. Check all three languages and both access levels. Keep live databases, backups, exported reports, passwords and certificates outside Git. This release uses local tests. The archived workflow under legacy does not run on GitHub.

## Release checks

Run Test-YarnOS.cmd with Node 24. Tests use temporary records and a separate database. They cover simulated account permissions, offline retries, business calculations, screen templates, real local HTTP requests and encrypted recovery. These do not exercise Windows GUI events, printer drivers, the actual scanner, a native Android build or the factory Wi-Fi.

* web/public contains the active interface, language packs, domain logic and service worker.
* server contains the local API and database/backup code. No third-party runtime packages are installed.
* tests contains repeatable checks. docs contains setup and operating notes.
* android contains an optional older Android WebView wrapper for local preview only. Use the browser website on managed tablets for the shared workflows.
* legacy contains the previous project sources and design for reference. The former .NET/Docker backend, build workflow and sample web host belong to that earlier edition. They are outside the active startup path.

This build is intended for a supervised pilot. It stores a single workspace snapshot in SQLite, so check responsiveness and backup size with your actual volume before wider rollout. It has no cloud deployment, automatic bank transfers, tax filing, device-scale integration or dedicated heat-setting module.
