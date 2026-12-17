# YarnOS floor operations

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
11. **Payroll, Unit costs, Maintenance, Reports and Alerts** — See [Operating rules](../docs/RULES.md). Compare a full trial period with the paper registers before relying on a payslip.

## Page guide

Use the left navigation on a PC or the menu button on a small screen. Switch between English, हिन्दी and मराठी in the header. Light and dark preferences are local to the browser. Connected desks receive live updates.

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

The first owner sets up the workspace. There is no public sign-up after that. Use individual usernames. New browser profiles receive an automatic YOS code. Existing labels remain in Devices. Opening a different browser or clearing storage can create a new entry. A helper sees eligible stations in their unit. A linked worker sees their assigned stations. Both enter cartons and can access recent receipts from their own entries. Owner-only pages and financial records stay out of the staff view. Use the shared server to enforce these permissions. Anyone controlling a single-device test profile can access its underlying browser data.

## What is measured

All business dates follow India time. Weight is recorded to 0.001 kg, and amounts are in rupees with two decimals. Saved weights use integer grams, and amounts use paise. Entry timestamps are separate from packing dates. Historical rates are stored with carton wages.

Raw receipts go to one unit's common quality pool regardless of purchasing company. Issue the actual kg to TFO first. On-machine and waiting yarn stay in WIP. Optional heat batches move stock into a separate balance. Packing reduces the selected balance by the carton net weight. Values move at the pool's weighted average when posted. Enter earlier receipts, issues and transfers before later movements. A delayed carton can be posted against enough dated WIP in an open pay period. Never manufacture a purchase or change ownership solely to make an excess warning disappear.

Stock transfers have separate send and receive steps. In-transit kg is shown separately. Record measured losses in the wastage form. The packing-material register is manual. Record its expense once on purchase and enter zero expense when using those same items. Avoid double-counting repair costs across opening and completion.

## Packing and labels

* A valid station requires a registered quality, running motor and active worker assigned in its unit. Both motors share the machine sequence. Combining A and B requires the same operator, quality, TPM and direction. Worker colours can repeat in separate units. A worker login must be linked to that individual.
* Use an opaque quality code. Serial format is unit-quality-machine-YYMM-counter. One shared server allocates the sequence by unit, quality, machine and approved numbering month. Supplier, company, motor and lot do not split it. The initial month is the current posting month. At month change continue the old series until all device queues have been checked and the owner confirms reset in Weighing desk. The packing date continues to determine pay.
* A new packing entry always gets a fresh serial, including a reused box. Remove the old sticker. Reprint uses the existing serial and logs the request. Void only an unused carton before payroll, then re-enter it correctly. A voided serial stays retired.
* Use a 100 × 75 mm label and a Code 128 scanner in keyboard mode. Print at actual size with browser headers and footers off. Check date, serial, twist, cones, gross, net and scan result. Supplier, owner company, worker, costs and rates are omitted. Test your actual printer, especially long serials.
* Warping dispatch accepts the barcode as keyboard input. Enter the actual consuming company independently. A partial return retains the original carton and never pays wages again. Booked consumption draws down the oldest dispatch first. Count adjustments can create a difference against book stock. Monthly estimated use includes recorded consumption less the signed count variance. It can include unknown losses. A positive unexplained surplus is not attached to an invented serial.
* The last-Friday reminder starts two days early. The count is recorded against the intended month with the real date. Check the first count against physical opening stock. The count is one per machine/quality/month. Enter transactions chronologically.
## Reports, controls and limitations

* Reports default to April 1 through today. Apply other dates to export the visible tables as CSV or print. The company comparison uses invoice kg in the range and the latest output allocation for the packing date. Opening stock is separate. Negative differences are warnings. Physical pooled source and finished-company assignment are different records.
* Unit processing cost includes posted earnings, the TFO percentage of the electricity bill, repairs and other posted unit expenses. Wages use the pay-period end date and ignore cash payment timing and advance recoveries. Electricity includes the full allocated bill for each bill month touched by the range. Prefer complete months. With raw yarn adds the recorded value of packed WIP. The result stays provisional until every cost and pay run has been posted.
* Alerts are inside the app. Refresh to update. They include low stock, supplier and electricity dues, payroll, repairs, overdue counts, numbering, unassigned cartons, transfers and backup age. An administrator can enable selected external alerts by webhook or Telegram.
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

## Weighing and printing

Choose the motor and worker colour, then enter cones and actual empty carton weight. Where available, use **Connect digital scale** in a secure browser and select the intended serial port. The reader expects 9600 baud, 8 data bits, no parity and one stop bit. It accepts newline-delimited positive readings such as `ST,GS,+16.000 kg` and `16000 g`. Three consecutive matching readings unlock saving. A changed, unstable or stale reading clears the field. Confirm gross mode at the scale. Disconnect to type manually. Reconnect when a new weighing screen opens.

For optional steaming, move kg from TFO WIP in Inventory. Record steam loss against that batch with a reason. Choose the matching heat batch when weighing. An empty heat selection takes from ordinary WIP. The separate previously weighed payroll batch controls wage coverage.

With the server offline use the same prepared staff account and browser within 24 hours of the last online login. Print a **PENDING – DO NOT DISPATCH** slip for each queued entry. Match the last eight characters of its local ID in Latest cartons, time, worker, machine and weight against the queue. Keep pending cartons separate. After reconnection verify the accepted receipt and replace the slip with a final barcode label before dispatch. Rejected entries remain for review. Use Sync now after correcting the cause. Never clear site data with outstanding entries.

Each authorized label request reserves a print number. The first is unmarked and the next requests carry R1, R2 and so on. A cancelled browser print dialog still consumes its number. Browser software cannot confirm physical output. Remove older labels.

The yarn flow, floor and desk receive live updates while connected. Finish an unsaved draft before refreshing station options.
