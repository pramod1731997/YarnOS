# YarnOS | Phase 0
**Business rules and logical database design • 12 December 2026 • v1.0**

Standalone TFO management for multiple units and purchasing companies. This is a design baseline. The examples use illustrative quantities. Proposed defaults are identified for review.

## 1. Owner's year-end view

Use 1 April through 31 March. Filter by financial year, company, quality and unit. Display purchase quantity, raw yarn available, kg issued to production, open work in progress (WIP), net packed production, finished allocations, unallocated kg, transfers, returns and unexplained kg. Show the last successful sync for each device beside the totals.

**Keep three independent records.** The supplier invoice establishes who bought the yarn. A packing entry establishes when and where yarn was produced. An owner allocation establishes which company the owner assigns the finished output to. Record the actual consuming company separately at warping. One physical quantity can appear in each view, so avoid adding these views together.

| Question | Calculation or action |
|---|---|
| Has assigned production exceeded this year's purchases? | Compare production for the packing year attributed to the company against that company's net purchase kg. Flag an excess for review. Show zero purchases with any output as a separate warning. |
| Is the quantity explained? | For each quality, calculate opening raw + opening WIP + net raw receipts + net inbound raw/WIP transfers − closing raw − closing WIP − net packed output − verified process losses + verified gains. Show any residual as unexplained. Count only movements across the selected boundary. |
| What finished yarn remains? | Opening finished stock + packed + finished receipts and returns − dispatches − other finished issues ± approved corrections. Include in-transit inventory once in consolidated totals. |
| What should we buy? | Proposed forecast per quality = max(0, forecast raw use through selected date + desired closing reserve − usable raw stock − confirmed inbound orders due by that date). Show the consumption window and expected deliveries. Missing usage history requires an owner estimate. |

**Example.** With 200 kg opening raw stock, 1,000 kg net purchases, 1,100 kg packed and 100 kg closing raw, the purchase comparison flags 100 kg excess. With no other movements or WIP, the physical reconciliation difference is zero. An extra purchase solely to clear the warning would overstate the operational requirement.

For company reports identify pooled input usage as estimated wherever attribution is inferred. Show unassigned output and unsupported differences separately. A pooled production estimate alone cannot establish company ownership. Proposed usage alerts at 80%, 90%, 95%, 100% and above are configurable. A missing closing measurement leaves reconciliation provisional.

### Allocation and period close

1. Owner selects cartons individually, by scan, or in bulk by date, unit, machine, quality and twist. Display the total kg, previous company, destination company and effect on the purchase comparison.
2. Allow allocation after packing, including after dispatch. Retain earlier supplier, production, destination and payroll records. Record reason, reference, effective date, entry time, user and previous assignment. An allocation never creates additional production or a physical stock move.
3. Proposed default is one current finished allocation per carton. Mixed purchasing sources can feed one carton. A return retains its history. If splitting finished ownership within a carton becomes necessary, validate allocated kg against the carton total.
4. At closing, reconcile offline devices, unassigned cartons, opening and closing raw/WIP measurements, transfer differences, supplier dues, unpaid earnings, employee advances and outstanding changeover balances. Document actual transfers separately. Review incomplete records before owner approval.
5. Carry closing balances forward exactly once, including packed, in-transit and warping stock. Preserve serial numbers and outstanding obligations. Lock the approved snapshot. Later changes require a dated adjustment or a logged owner reopening with a revised snapshot.

## 2. People, locations and production

- Support 10+ machines and expansion across units. Numbers start at 1 in each unit. Each machine has motors A and B, approximately 400 configurable spindles in total. Operate continuously without shifts. Keep effective dates for machine moves, motor quality, twist, direction and worker assignments.
- Allow one operator on both motors, or two operators sharing six motors across three machines. Worker colour is unique among active workers within a unit. Store the actual worker ID, colour at production, and the separate login that entered the carton. Preserve identity when colours are reused.
- Record supplier, purchasing company, invoice and date, lot, low-twist quality, received kg, rate, discounts, taxes, freight, due dates, receipts, returns and payments. Support partial bill settlement, supplier advances, credit notes and outstanding ageing.
- Pool identical raw quality in each unit. A unit can hold yarn bought by several companies. Record issues to TFO separately from finished output. Proposed FIFO allocation uses the oldest available receipt layers at issue. Preserve source references across transfers. Keep unmeasured usage provisional.
- Transfers move kg from source to transit, then to destination on receipt. Record partial receipts and flag differences for owner review. Purchase attribution survives movement. Physical transfers within the business cancel out in the consolidated count.
- In-house heat setting ends with immediate weighing and packing. A dedicated heat-setting module is deferred. Retain on-machine, waiting and in-heater quantities for changeovers and settlements.

## 3. Carton entry, numbering and dispatch

Helper selects machine, motor A/B/both and confirms colour. Suggest current assignment and capture packing date separately from entry timestamp. Default 15 cones, editable to any positive integer. Capture gross and actual carton tare in kg to three decimals. Save the fixed tube weight used on that date. Net = gross − carton tare − cone count × tube weight. Require positive net. A 100 g tare change must affect net by exactly 100 g.

One machine and one worker per carton. Combining both motors requires the same quality. Proposed guard also requires identical twist and direction because the printed sticker and rate use one twist. For mixed motors retain both references. Leave individual motor kg unknown unless measured.

**Serial example** — U01-Q01-M03-2612-0001. Sequence by unit, confidential quality code, machine and owner-approved numbering period (YYMM). Both motors share a sequence. Lot and purchasing company changes do not reset it. Keep codes stable. Each reuse of a physical box gets a new label. Remove or fully obscure previous barcodes.

- Reserve disjoint offline number ranges per registered device. Retire unused numbers on device replacement. On exhaustion keep the entry pending until a valid number is available. Record gaps and prevent duplicate serials centrally.
- Continue the current series until the owner approves the monthly reset. Reconcile issued ranges and pending cartons before switching. A disconnected device must reconcile its old range before adopting the new period. Packing date determines payroll independently.
- Print only date, serial number, twist, cone count, gross kg, net kg and Code 128 barcode encoding the serial. Proposed size 100 × 75 mm. Queue printing after durable save. Reprints use the same serial and leave an audit entry. Verify website and Android printing with the actual printer while the main PC is off.
- Scan cartons into a dispatch to a named warping machine and consuming company. Show total cones, net and gross kg. Validate location, available balance and repeated scans. Confirm once. Queue unsynchronised conflicts for review. Preserve the original serial for returns, recording the actual kg returned and remaining balance. Prevent a second wage credit.

## 4. Warping, maintenance and costs

Schedule physical balance entry on the last Friday each month, normally within two days either side. Store the intended month and actual count timestamp separately. Record kg by warping machine and quality. Compare successive counts using previous physical balance + receipts − returns − current physical balance. This includes unmeasured losses. Record movements between count and calendar close separately. Without measured consumption, report month-end estimates as provisional. Never count the same carton in packed and warping stock.

One shared electricity meter per unit covers TFO, powerlooms and warping. Record readings, kWh, bill period, billed amount, due date and payments. Retain the allocation method and estimated TFO share. Proposed starting method is owner-entered percentages totalling 100%. Record downtime, affected motor, cause, repairs, parts expenses, engineer visits and next service.

Keep payroll, helper, engineer, electricity, repairs and other expenses by unit. Processing cost per kg = period processing expenses ÷ net packed kg in that unit. Use earned wages once, independent of advance recoveries and payment timing. Show no rate when output is zero. Identify estimates for shared costs. Keep raw purchases separate from processing expenditure.

## 5. Payroll and clearance

| Event | Rule |
|---|---|
| Piece pay | Packing on days 1–15 pays on the 26th. Packing on day 16 through month-end pays on the following 11th. Sum eligible kg × saved quality and twist rate. No absence deduction. |
| Fixed pay | New operators and helpers use monthly salary ÷ 30 per absent day. Record attendance. Keep production statistics while the employee is fixed-paid. |
| Engineer | ₹1,500 per covered machine per month, charged to its unit. |
| Changeover | Owner chooses the 1st or 16th and measures tagged net yarn on motors, waiting for heating and inside the heater. Exclude overlapping batches. Record kg by operator, quality, twist and batch. Deduct previously covered kg only when that yarn is packed. Carry unmatched kg forward. |
| Departure | Include unpaid earnings and eligible unpacked net kg approved by owner. Exclude fixed-covered and previously paid quantities. Retain links after account deactivation. Later packing affects inventory only. Compare final packed total to approved kg when the batch is complete. |
| Advances | Record advances, recovery selected each payday, prior dues, partial payments, payment modes and balances. Link adjustments to original records. Produce printable payslips in English, Hindi and Marathi. |

## 6. Offline and access design

Deliver a responsive website and Android app from the first build. Proposed stack is React with IndexedDB, Kotlin with Room, ASP.NET Core and PostgreSQL. Use individual English, Hindi or Marathi preferences. A company PC, tablet or phone must support helper entry when the main PC is off. Remote visibility depends on a reachable sync service and internet. Azure setup is deferred.

Owner manages all units and approvals. Each unit's helper and any authorised operator can submit permitted entries, view their receipt and request corrections. Restrict confidential quality mappings, rates, financial data and reports to the owner. Limit offline data to the authorised forms. Register devices, enforce permissions on the server, lock idle sessions and preserve old records after disabling a login. Offline revocation takes effect on reconnection.

Save each operation and its pending sync record in one local transaction. Use a unique operation ID across retries. Commit stock, wage eligibility and audit records together on acceptance. Route conflicting versions, duplicate physical cartons and late entries in locked periods to owner review. Display last sync, pending entries and conflicts by device. Store business dates in India time and event timestamps in UTC.

Alert the owner to low stock, supplier dues, salary dates, abnormal production, maintenance, electricity bills, monthly verification, numbering resets, device registrations and failed backups. Schedule nightly encrypted backups and catch up missed copies to the owner's chosen Windows disk. Track latest backup and latest verified local copy independently. Test restoring sample cartons, audit history and wages. Unsynchronised entries remain only on their originating device.

## 7. Logical database design

Use immutable internal IDs, exact decimal kg and currency, foreign keys and effective dates. Enforce unique business keys in the central database. Reports derive balances from posted movements. Corrections reference original events.

| Records | Keys and relationships |
|---|---|
| Company, Unit, Quality, Supplier | Independent masters. Unique unit and confidential quality codes. Many companies can supply any unit through receipts. |
| Machine, UnitPlacement, Motor, MotorRun | Unique active machine number per unit. Motor keyed by machine and side. Non-overlapping runs link worker, quality and twist. |
| Worker, ColourAssignment, PayTerms, Rate | Effective-dated unit colours, salary basis and rates. Preserve historical values. |
| Invoice, ReceiptLine, Payment, BillApplication | Invoice identifies purchasing company and supplier. Lines carry quality, lot, kg and cost. Apply payments to bills through amount rows. |
| StockMovement, Transfer, ReceiptAllocation | Each movement links source, destination, quality, kg and originating operation. Receipt layers support proposed FIFO estimates. |
| NumberPeriod, SerialRange, Carton, CartonMotor | Unique full serial. Carton references operator, motor run history, tare inputs and packing date. One or two motor links. |
| FinishedAllocation, DispatchLine, ReturnLine | Versioned owner allocation by carton. Dispatch identifies consuming company and warping destination. Returns link to original lines. |
| WarpCount, CountLine, YearClose | Actual timestamp, intended period, quantities and owner approval. Unique active close per year and scope. |
| Attendance, CoverageBatch, CoverageUse, WageLine | Batch type distinguishes fixed coverage from paid clearance. Uses link specific kg to carton. Prevent double credits. |
| PayRun, Payslip, Advance, Recovery, Settlement | Link worker and period to wage lines, approvals, advance balances and actual payments. |
| Meter, Bill, PowerShare, Expense, ServiceEvent | Unit-scoped costs with one source reference per charge. Service events link machine and optional motor. |
| User, Device, UnitGrant, SyncOperation, AuditEvent | Unique operation ID, actor, device, unit, event time, previous and revised values, reason and approver. |
| PrintJob, Notification, BackupRun | Track reprints, warning resolution, backup checksum, local download and test restore status. |

## 8. First acceptance checks

1. Two offline helpers in separate units use blue workers and machine 1. Sync twice. Confirm distinct serials, correct worker IDs and exactly one stock record per carton.
2. Pack 15 cones at 25.800 kg gross, 0.850 kg carton and 0.050 kg per tube. Expect 24.200 kg. Retry a failed label. Scan twice and accept one dispatch.
3. Allocate a 24.200 kg carton to A, dispatch to B, then correct the allocation to C. Consolidated production remains 24.200 kg. The consuming company, payroll and original receipt history stay traceable.
4. Pack 70 kg including 18 kg tagged before changeover. Expect 52 kg payable. Clear a different batch at 10 kg and pack 9.8 kg later. Expect −0.2 kg inventory variance and no extra wage.
5. Enter a 15 December carton on 16 December. Expect 26 December payday. A 16 December carton pays on 11 January. Test closing with a pending device.
6. Count April stock on 1 May, preserve the April verification period and reconcile intervening movements. Reopen and reclose a test year without duplicating opening balances.

**Defaults to validate in the pilot** — FIFO for purchase attribution, one finished owner per carton at a time, identical twist for mixed motors, fixed monthly salary split between paydays, electricity allocation percentages, barcode hardware and backup destination. A separate wastage register, packing-material inventory, heat-setting management, digital scale integration and outside sales are deferred.
