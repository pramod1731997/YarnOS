# YarnOS 5.0 · Factory Edition

Open **Planning & review** from the owner dashboard. Sync offline cartons before updating tablets. Existing databases, serial prefixes, accounts and payment history stay in place. Practice mode is temporary and clears on reload.

## Running the factory

1. **Accounts** lets the founding administrator add owners. Choose one company for access to its purchases, payments, quotes, bookings and reconciliation. Supplier and quality names and unit codes are common. Choose all factory operations for shared staff, machine, ledger, payroll and reporting access. Only the administrator manages users, devices, external alert preferences and full backups. Changing owner scope revokes registered devices. Review and approve them again under Devices when appropriate.
2. **Corrections** lets an owner select a record, revise an amount or applicable due date and supply a reason. Purchases, expenses, electricity, maintenance, sales, payments, quotes and bookings have safeguards. Historical amounts cannot be changed after dependent stock consumption, booking delivery or financial close. Posted cartons use void and reweigh. Pay corrections use the reviewed slip and rate workflows. A correction preserves the original row and adds an audit entry.
3. **Motor capacity** assumes continuous operation, half the machine spindles on each motor and two twists per revolution. Estimated kg/day = 2 × RPM × 1440 × motor spindles × denier ÷ TPM ÷ 9,000,000. Record weekly RPM and enter denier under Purchase plan. Ratios use the previous seven complete days of packing and current settings. They are approximate, especially after changes or heat-setting delays.
4. **Quotes & bookings** keeps separate supplier price histories. Enter pre-tax prices and GST percentage. A booking creates no payable. Record each delivery against its booking with matching unit, company, vendor, quality and agreed total before GST. GST increases supplier dues. Stock valuation uses pre-tax cost. Cancel any unfilled remainder with a reason.
5. **Financial year reconciliation** shows opening plus purchases less allocated production by company and quality. The shortfall estimate projects the last 30 calendar days to March 31 without adding unreceived bookings. Inspect unallocated cartons and check actual balances before closing in Reports.
6. **Costs & sales margins** estimates delivered sales margins from yarn value plus the unit's posted monthly processing cost per packed kg. Costs are provisional until all slips and expenses have posted. Each grouping repeats the same production. Do not sum across groups. Record TFO share including heat when entering the bill. Enter the heat subset and other shares in Allocate electricity. These are owner estimates where there are no submeters.
7. **Daily summary** shows the last seven dates by unit. Purchase plan uses 14 complete days of issues, target coverage, lead time, raw stock and open bookings. Each unit-quality budget is independent. Check stale prices and overdue deliveries before relying on suggested quantities.
8. **Worker trends** compares weekly kg and twist-equivalent output. Combined motor cartons are split only for motor estimates. Worker wages are unchanged.
9. **Weight review** flags confirmed exceptions. With five or more comparable cartons, it uses up to 30 prior per-cone weights, a median and a tolerance of at least 15%. Optional one-line or two-line markings distinguish temporary colour overlaps.
10. **Waste register** records raw and TFO losses and includes heat losses. This area also shows backup freshness and administrator notification options. The optional daily webhook sends yesterday's aggregate production once per day after the chosen IST hour. External delivery requires a configured server destination. Pair a Windows receiver separately and verify its local disk.

## Automatic release

The GitHub workflow tests pull requests and main on Node 24. Only the current main revision can deploy after successful tests. The Azure identity uses GitHub federation, with VM read and run-command permissions on vm-yarnos. Maintain strict control of main and workflow changes. The release job stages checked chunks, boots a trial server, verifies a SQLite snapshot before replacing the application, checks the HTTPS site and checks database integrity. It restores the previous application on activation failure. The snapshot stays on the VM. Review disk use and retain independent backups. An old version may lack current access restrictions. Never downgrade across authorization changes with scoped users active.

## Earlier features

## Editing factory settings

Open **Factory** as the owner. Expand a quality marked **Edit**. Check its code, name, tube weight in kg (80 g is 0.080 kg) and low-stock threshold. Enter a reason and save. You can also reach this editor in **Yarn & rates**. Sync outstanding packing entries before changing a quality. Refresh the helper screen afterwards. Stale station entries require review.

* Renaming keeps stock and rates together. The original code remains the carton serial prefix. Recorded weights and existing serials stay unchanged. Create a separate quality for different yarn.
* Edit company names and unit heat-setting availability in Factory. Edit supplier names in Purchases. Review changes in the setup history and Activity.
* Select a machine on the floor to edit its settings, including spindle count, full cone weight including the tube, and motor power and twist. Numbers with historical activity stay locked. Use Workforce to revise staff pay and assignments.
* For heat setting at another unit, select a destination and the source motor when moving yarn. The receiving helper packs against the transfer. The original worker receives production credit.
* Use Practice mode from Factory to try changes with sample data. Closing or refreshing the practice tab discards its changes. It cannot print labels or back up data.

Run `node --test tests/*.mjs tests/*.cjs` with Node 24 from this directory. The setup test uses an isolated server and temporary data.

## Pay corrections and engineer salary

The 4.0 audit identified a missing rate editor and an engineer role that was hard to find. Both are addressed in this release.

* **Yarn & rates → Edit rate** updates worker pay per net kg for one yarn code, twist and direction across units. Use the existing date for corrections or choose a later effective date up to today. Later scheduled rates are preserved. Enter a reason and review the affected cartons and wage difference. The history shows the original rate, replacement, editor and time. New purchases and supplier prices are separate.
* If a change affects a posted period, approved final weight or locked financial year, choose a later date. Concurrent entries require a refresh and another preview. Original packing records remain intact. Pay calculations and reports apply the ledger corrections.
* **Payroll → Engineer salary → Add engineer** opens Workforce with the role selected. Enter a name, joining date, serviced units and monthly rupees per machine. No login is created. The monthly figure assumes today's machines for the full month. Actual slips use machine days in each half-month. The balance shows unpaid posted slips. Use Workforce to edit an existing profile.

Local-first TFO inventory, production, dispatch and payroll. Runs in a browser with English, हिन्दी and मराठी controls. The shared server uses Node.js 24 and built-in SQLite. No npm install, Docker or cloud account is required.

## Owner dashboard in 4.0

* **Overview** opens at sign-in. Select a unit and yarn quality. The date controls packed net kg, carton counts, production mix, trends and latest receipts. The current day is partial. Voided cartons are excluded.
* **Factory** shows both motors on each machine. Use **Shared** for machines with two different assigned workers. Expand A or B to see the worker, colour, temporary cover, recorded status and RPM. The illustration is schematic. Machine totals include combined cartons once. The existing machine editor and weighing desk remain available.
* **Record RPM** opens Maintenance with the machine and motor selected. The owner enters the date, whole RPM and who checked it. Engineers need no login. Active motors with no reading or a reading at least seven days old appear in the due list. The latest measurement date wins. A later entry for the same day supersedes that reading and retains the history.
* **Analytics** shows supplier balances, the seven-day packing trend, twist mix and estimated cost per kg. Costs use posted current-month figures for all qualities in each chosen unit. Missing expenses or unposted wages can understate costs. Warping stock covers all units.
* Stock cover divides today's raw stock by the average daily kg issued to TFO over the last 14 complete calendar days. Review low-stock thresholds and cover of three days or less against pending deliveries. Short histories or bulk issues can skew this estimate. No use recorded gives a dash.
* Machine states and stock are recorded balances. They do not infer uptime. On each device, sync queued cartons before refreshing to load the new version.

## Page tutorials

Select **How to use** beside the workspace status for a three-step guide to the current page. Owners can browse all 18 topics in the same window without changing a form. Entry accounts get the weighing tutorial, including when offline. Change the language in the header before opening a guide.

Owner setup and sign-in no longer ask for a device name. Each new sign-in profile gets a YOS code. Existing device labels and revocations remain in effect. These codes identify browser registrations, not physical hardware. The first owner still needs the private setup key on the shared server.

## Daily work in 3.2

* **Dashboard** compares seven days of net packing against the previous week. Check setup reminders before giving a helper the tablet.
* **Inventory** finds a carton by serial or barcode. Review its history and assign exact kilograms to one or more companies. The total must match the carton. This changes ownership reporting while retaining a single physical carton.
* **Warping** collects up to 100 scans for a single dispatch. Check the list, submit once and print the manifest. If a carton changed on another device, resolve the conflict and resubmit the batch. No partial dispatch is posted.
* **Payroll** lets you choose a date in either half of the month, check staff and review slips before payment. The 1st–15th is due on the 26th. The 16th through month end is due on the 11th of the next month. Review final settlements separately.
* Record **customer receipts** against sales and review the remaining balance. Search the activity log to check who posted an entry.
* **Backups** adds a passphrase-protected download and an optional [Windows receiver](docs/ADMIN_SETUP.md#windows-backup-receiver). Pair it on the factory PC before relying on nightly local copies.

For a shared upgrade from 3.1, keep the existing data directory, keys and environment. Replace the server and web code together while the service is stopped. After restarting, refresh each device and confirm it shows 3.2. Do not clear browser data with pending cartons.

**Start a trial** by opening this folder in VS Code and choosing **F5 → YarnOS · Single device**. For a shared database, run **Start-YarnOS.cmd**, visit http://127.0.0.1:8787 and use the first owner setup key in the terminal. Browser-only records and shared records are separate. Import old browser data before creating a server owner.

**Before upgrading**, sync every tablet, take a verified backup and save the recovery key separately. Stop the old server. First startup creates a 3.0 database copy and migrates the records automatically. Follow the [admin guide](docs/ADMIN_SETUP.md) before switching factory devices.

| Guide | Topics |
| --- | --- |
| [Operator SOP](docs/OPERATOR_SOP.md) | All 18 pages, factory setup, scale, packing, labels and warping |
| [Payroll guide](docs/PAYROLL_GUIDE.md) | Pay dates, deductions, advances, changeover, departure and audited corrections |
| [Admin setup](docs/ADMIN_SETUP.md) | Windows, LAN certificates, roles, backup policy, alerts and restore |
| [Engineering notes](docs/ENGINEERING.md) | Source layout, testing, benchmark scope and release limits |

```mermaid
flowchart TD
 Raw[Raw pool] --> TFO[TFO WIP]
 TFO --> Heat[Heat-setting]
 Heat --> Pack[Packed carton]
 TFO --> Pack
 Pack --> Company[Company allocation]
 Company --> Warp[Warping dispatch]
 Warp -->|Partial return| Pack
```

```mermaid
flowchart LR
 Draft[Encrypted offline queue] --> Sync[Device token sync]
 Sync --> Check{Accepted?}
 Check -->|Yes| Serial[Server serial and label]
 Check -->|No| Review[Review on tablet]
 Review --> Sync
```

Only staff packing works offline in shared mode. A pending slip cannot authorize dispatch. Leave the website open for automatic retries. Check the physical printer, scanner, scale and factory network during a supervised trial before switching registers.
