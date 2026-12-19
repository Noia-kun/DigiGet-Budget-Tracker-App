# DigiGet

A personal income and expense tracker built with Expo (SDK 58), React Native, TypeScript and NativeWind. It is local-only: all data is stored on the device (AsyncStorage) and works fully offline. There is no backend, account or sync.

## Features

- Income and expense entries with categories, notes and a calendar date picker
- Each entry can be saved in its own currency (PHP by default, plus QAR, USD, EUR, GBP, CAD, AUD, JPY). Totals are shown in the currency you select
- Remaining balance carries over between months. Log an income entry (for example "Starting balance") for money you already have
- Monthly budgets per category, with progress on the Insights tab
- Recurring entries (weekly, every 2 weeks or monthly) for things like rent, salary and subscriptions, added automatically when they come due
- Send money home (optional): record transfers with the fee and the amount your family received, and see what they cost compared with the market rate
- Home: remaining balance, spending breakdown, recent activity and a floating Add entry button
- Activity: search plus filters for type, category, date range and amount range
- Custom categories (archive/restore keeps history)
- Daily reminders at a time you pick
- JSON backup: export your data to a file and restore it from Settings
- First-use onboarding that can be replayed

## Run locally

Requirements: Node.js and pnpm 9.12.0.

```sh
pnpm install
pnpm dev        # Expo web on http://localhost:8081
npx expo start          # open on a phone with Expo Go (same Wi-Fi)
```

Reminders use local notifications, which work in Expo Go. Use an installed APK for the final check of background delivery.

Checks: `pnpm check` (TypeScript), `pnpm lint`, `pnpm test`.

## Currency

Each entry stores the currency it was entered in. The currency in Settings is the display currency: Home, Activity and Insights convert every entry to it using exchange rates. Stored amounts are never changed, so switching back is exact. Choose an entry's currency with the symbol next to the amount in the Add entry form.

Rates come from the free [Exchange Rate API](https://www.exchangerate-api.com) open endpoint. They are refreshed when the cached copy is older than 12 hours and cached on the phone. Offline, the app uses the cached rates, or an approximate bundled table (`shared/rates.ts`) if none were ever fetched. Only the rates list is requested; no ledger data leaves the phone.

## Budgets

Each expense category can have a monthly limit (Insights → Set budgets). A limit is stored with its currency and converted to the display currency, and it repeats every month. The Budgets card on Insights shows spent versus limit, with the amount left or over in words as well as by color.

## Recurring entries

Choose Repeat in the Add entry form to make an entry repeat weekly, every 2 weeks or monthly. There is no server, so due entries are added whenever the app opens or returns to the foreground, including any missed while it was closed. A start date in the past adds the missed entries right away. Each generated entry has a fixed id and each rule remembers how far it has run, so nothing is added twice and an entry you delete stays deleted. Monthly rules on the 29th to 31st use the last day of shorter months.

Generated entries are normal entries (shown with "Repeats"), and editing one changes only that entry. Rules are listed under Settings → Recurring entries, where you can stop them. Entries already added stay.

## Send money home

Turn it on under Settings → Send money home and choose your family's currency. The Add entry form then shows "Sending money home? Record it here". Enter the amount you sent, the fee and the amount your family received. The app shows the rate you got next to the market rate and the estimated cost.

A transfer is saved as a normal expense in the sending currency (fee included) in a built-in Send home category, so your balance, budgets and spending breakdown include it. Each transfer also stores the received amount, the fee and the market rate when you saved it. The cost is the fee plus the gap to that market rate, and it appears on the Insights tab as "Sent home in <year>".

Market rates are approximate mid-market rates from the exchange-rate source above. A transfer saved without an up-to-date rate counts as sent money but is left out of the cost totals.

## Build an APK

Requires an Expo account (`npx eas-cli login`).

```sh
npx eas-cli build --platform android --profile preview
```

Open the build link on your phone to download and install the `.apk`. Use this build to check the app icon, the splash screen and reminders delivered in the background.

## Project layout

- `app/` — Expo Router screens (`(tabs)`: Home, Activity, Insights, Settings)
- `components/ledger/` — shared UI (header, logo, month picker, rows), transaction composer, budget editor, calendar date field, send-home sheet, inline SVG icons
- `hooks/ledger-context.tsx` — local persistence and ledger state
- `shared/ledger.ts` — types, default categories, currency/date/summary helpers, backup validation
- `shared/rates.ts` — exchange-rate fallback table and conversion
- `shared/budgets.ts` — budget progress per category
- `shared/recurring.ts` — recurring entry scheduling
- `shared/remit.ts` — transfer cost calculations
- `lib/` — theme provider, backup export/import and exchange-rate cache
- `tests/` — Vitest unit tests

## Data

The ledger is one JSON snapshot in AsyncStorage under the key `pocket-ledger.v1`. Uninstalling the app or clearing its data deletes it.
