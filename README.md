# Submeter

Mobile-first web app for computing electricity bills from submeter readings.
All data stays on the device. There is no backend.

| Command | What it does |
| --- | --- |
| `npm run dev` | Run locally |
| `npm run dev:phone` | Run and open to phones on the same Wi-Fi |
| `npm test` | Run all tests |
| `npm run lint` | Check code style |
| `npm run build` | Type-check and build to `dist/` |

## Preset rates

`public/rates.json` ships with made-up **sample** numbers. To use real rates, copy them
from the provider's official announcement and set `isSample` to `false`:

| Field | Meaning |
| --- | --- |
| `provider` | Name shown in the app |
| `rate` | Pesos per kWh, up to 4 decimals |
| `effectiveMonth` | `YYYY-MM`. The app warns when it is not the current month |
| `sourceUrl` | Link to the announcement |
| `isSample` | `true` shows a "SAMPLE" warning in the app and on the bill |

## Hosting

Run `npm run build` and upload `dist/` to any static host. The site must use HTTPS:
installing, offline use and the share menu do not work without it.

## Where things are

- `src/lib`: calculations and checks, with no UI or database code
- `src/db`: everything stored on the device (IndexedDB)
- `src/services`: camera photos, bill image, sharing, loading rates
- `src/strings.ts`: all Taglish wording

## Demo data

Import `demo/submeter-demo-backup.zip` in Settings to see the app with made-up rooms and bills.
Importing replaces everything on the device, so do not do it over real data.
