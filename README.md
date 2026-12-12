# YarnOS
Offline-first TFO production and payroll project for multiple units.

## Phase 1.1 · Design preview
Download [YarnOS.html](web/public/YarnOS.html) and open the saved file in a browser. Choose Industrial, Business or Glass and switch between the two sample units. The figures are fictional. The preview stores no factory data.

- **Web** — In web/ use Node 22.12+ and run `npm install`, then `npm run dev`. The React host embeds the standalone concept selector.
- **Android** — Open android/ with JDK 17, SDK 35 and Gradle 8.11.1. Run `gradle assembleDebug`. The Compose shell loads the same offline asset in a WebView. Debug builds are for design review only. Stable signing is pending.
- **Backend** — Run `dotnet run --project backend` with .NET 10 and check /health. This endpoint checks process health only.
- **Database** — Apply database/001_units.sql once to an empty development PostgreSQL database using psql with ON_ERROR_STOP=1. It creates company, unit, machine placement and motor tables.

See [design notes](docs/preview.md) and [Phase 0 business rules](YarnOS-Phase-0.md). Authentication, translations, real data entry, sync and payroll are later milestones.
