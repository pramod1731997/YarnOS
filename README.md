# YarnOS 3.1 · Production Hardened Edition

Local-first TFO inventory, production, dispatch and payroll. Runs in a browser with English, हिन्दी and मराठी controls. The shared server uses Node.js 24 and built-in SQLite. No npm install, Docker or cloud account is required.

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
