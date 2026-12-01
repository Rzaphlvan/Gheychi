# ✂️ قیچی (Gheychi) — Barber Booking & Management Platform

Development MVP for **Gheychi (قیچی)** — a Persian-first RTL website, SQLite-backed API,
admin workflows, and a Kotlin Android app. This is not production-complete: payment-provider
integration, production deployment/auth hardening, and some web/Android feature parity remain outstanding.

## Design system — «tonic & brass»

| Token | Light | Dark |
|---|---|---|
| Background | porcelain `#F3F4F2` | green-black `#121A16` |
| Primary | tonic green `#22503F` | brass `#D9A54C` |
| Accent | brass `#C8933F` | brass `#D9A54C` |
| Display type | Markazi Text (Persian Naskh serif) | ← |
| UI type | Vazirmatn | ← |

Fonts are self-hosted via `next/font` — zero runtime requests, zero CLS.
Theme toggle persists to `localStorage` with a no-flash inline init script.

## Run on Windows

1. Double-click **`web-api.bat`**. It installs the web dependencies on first run, then starts the website and REST API at `http://localhost:3100` plus the WebSocket service at `ws://localhost:8787`.
2. To build and install Android, connect a USB-debugging phone or start an emulator, then double-click **`android-build-run.bat`**. It builds the debug APK, installs and launches the app, and configures the development API address/USB forwarding for the connected target.

Keep the web/API window open while using Android. Requires Node.js 22.5+, JDK 17, Android SDK/Platform-Tools and a device/emulator. You may also run `npm ci`, `npm run dev`, and `npm run ws` manually from this folder.

## SEO

- Semantic RTL HTML, single `h1`, labeled landmarks
- `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, SVG icon
- Full metadata: OG + Twitter cards, canonical, fa_IR locale, keywords
- JSON-LD (Organization + SoftwareApplication with ratings)
- `theme-color` for both color schemes, `prefers-reduced-motion` respected

## Structure

```
src/
├── app/
│   ├── page.tsx               # Landing: ticket hero, service menu, price board
│   ├── sitemap.ts / robots.ts / manifest.ts
│   ├── api/v1/                # REST API for the Android app (catalog, bookings)
│   └── admin/(panel)/         # 15-page dashboard (bookings, staff, reports, …)
├── components/
│   ├── ui/                    # button, card, badge, table, dialog, …
│   ├── admin/                 # AdminSidebar, RevenueBars, BookingStatusActions, …
│   └── ThemeToggle.tsx        # dark/light switcher
└── lib/                       # types, utils (fa digits, Jalali dates), mock data
server/ws-server.mjs           # WebSocket realtime server (npm run ws)
android/                       # Kotlin + Compose app (see android/README.md)
```

## Demo backend

Requires Node.js **22.5 or newer** (uses Node's built-in SQLite). In development, the database
is created at `data/gheychi.sqlite` and initialized with demo accounts/data. Sign in with a phone
number, email, or username. Seeded phone accounts `09120000001`–`09120000006` (super-admin:
`09000000001`) use the configured `GHEYCHI_DEMO_PASSWORD` or default `GheychiDemo!1404`.
Development-only shortcuts are `admin/admin`, `user/user`, and `barber/barber`; these aliases are
not enabled in production. Do not use demo credentials or the local SQLite setup for production.

## Android (Kotlin)

`android/` is a complete Kotlin + Jetpack Compose project (MVVM, Material3)
consuming the platform over **three protocols** behind one repository:

- **REST** — Retrofit (`api/v1/*`) for load + mutations
- **WebSocket** — OkHttp WS with auto-reconnect for live booking events
- **gRPC** — grpc-kotlin coroutine stubs from `gheychi.proto` (streaming feed)

Build with Android Studio or `./gradlew :app:assembleDebug`. Details in
`android/README.md`.
