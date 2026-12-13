# Operating rules and pilot checklist

## What is measured

All business dates follow India time. Weight is recorded to 0.001 kg, and amounts are in rupees with two decimals. Saved weights use integer grams, and amounts use paise. Entry timestamps are separate from packing dates. Historical rates are stored with carton wages.

Raw receipts go to one unit's common quality pool regardless of purchasing company. Issue the actual kg to TFO first. On-machine, waiting and in-house heating yarn share the WIP bucket. Packing immediately after heating reduces WIP by the carton net weight. Values move at the pool's weighted average when posted. The system has no separate heat-setting register. Enter earlier receipts, issues and transfers before later movements. A delayed carton can be posted against enough dated WIP in an open pay period. Never manufacture a purchase or change ownership solely to make an excess warning disappear.

Stock transfers have separate send and receive steps. In-transit kg is shown separately. Record measured losses in the wastage form. The packing-material register is manual. Record its expense once on purchase and enter zero expense when using those same items. Avoid double-counting repair costs across opening and completion.

## Packing and labels

* A valid station requires a registered quality, running motor and active worker assigned in its unit. Both motors share the machine sequence. Combining A and B requires the same operator, quality, TPM and direction. Worker colours can repeat in separate units. A worker login must be linked to that individual.
* Use an opaque quality code. Serial format is unit-quality-machine-YYMM-counter. One shared server allocates the sequence by unit, quality, machine and approved numbering month. Supplier, company, motor and lot do not split it. The initial month is the current posting month. At month change continue the old series until all device queues have been checked and the owner confirms reset in Packing. The packing date continues to determine pay.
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
6. When the yarn is packed later, the owner chooses the exit batch in Packing. It posts actual inventory with zero new wages. Use Close weighed batch after all its cartons are recorded. A difference stays in the batch reconciliation. Closing a batch ends further tagging. Do not close one with cones still waiting.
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
