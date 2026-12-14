<div align="center">
  <img src="public/icon.svg" alt="Tiyma logo" width="80" height="80" />

  # تایما · Tiyma

  **A Persian-first barber booking and salon management platform.**

  Right-to-left web experience · Booking and operations dashboard · Kotlin Android client

  [Repository](https://github.com/Rzaphlvan/Tiyma) · [Report a bug](https://github.com/Rzaphlvan/Tiyma/issues)
</div>

---

> **Project status:** Development MVP. The app builds locally; production hosting, persistent production storage, payment integration, and security hardening are not configured. Do not use this demo for real customer data or payments.

## What’s inside

- **Persian-first web app** built with Next.js App Router, React, TypeScript, and Tailwind CSS, with RTL layout and light/dark themes.
- **Salon operations dashboard** for bookings, staff, services, branches, schedules, customers, reports, and finance workflows.
- **REST API** for authentication, catalog, availability, bookings, scheduling, and management operations.
- **Kotlin Android app** built with Jetpack Compose. The project includes REST, WebSocket, and gRPC client code; backend parity and end-to-end production behavior are not complete.
- **Demo SQLite data** initialized locally for development. The database file is intentionally excluded from Git.

## Tech stack

| Area | Technologies |
| --- | --- |
| Web | Next.js 14, React 18, TypeScript, Tailwind CSS |
| API and local database | Next.js Route Handlers, Node.js 22.5+, built-in SQLite |
| Realtime demo service | Node.js, `ws` |
| Android | Kotlin, Jetpack Compose, Retrofit, OkHttp, gRPC |

## Run locally

### Web app and API

Requirements: Node.js **22.5 or newer** and npm.

```bash
npm ci
npm run dev
```

Open [http://localhost:3100](http://localhost:3100). The API is served by the same Next.js process under `/api/v1/`.

On Windows, `web-api.bat` starts the web/API app and the WebSocket service together. Otherwise, start the WebSocket service in a second terminal:

```bash
npm run ws
```

The demo WebSocket service listens on `ws://localhost:8787` by default.

### Demo accounts

Demo accounts are created only outside production. For local development, the seeded accounts use the password configured in `TIYMA_DEMO_PASSWORD`; if unset, the source has a development default. Change it before sharing a local demo. Short aliases such as `admin/admin` are development-only and are not enabled in production.

The local SQLite database is created at `data/tiyma.sqlite`. Set `TIYMA_DB_PATH` to use a different local path. **Do not commit database files, demo credentials, or production secrets.**

### Android app

Open `android/` in Android Studio with JDK 17 or newer and an Android SDK installed, or run:

```bash
cd android
./gradlew :app:assembleDebug
```

By default the Android client points to local development endpoints. Follow [the Android README](android/README.md) for emulator/device networking and build details. Plain HTTP/WebSocket and the demo endpoints are for local development only.

## GitHub Pages and production hosting

GitHub Pages serves static files; it does **not** run this project's Next.js API routes, SQLite database, or standalone WebSocket server. A static Pages export would therefore not provide a working booking/admin app.

To run the full application, deploy the web/API server to a Node.js host and configure durable database storage. Deploy the WebSocket service separately if the Android client needs it. The current SQLite-backed demo is not production-ready, and free hosting filesystems may be temporary. No production deployment is configured yet.

For the configured cPanel host, follow [the cPanel deployment guide](docs/CPANEL_DEPLOYMENT.md). It requires Node.js 22.13 or newer and an SMS provider for production phone sign-in.

GitHub access for this repository uses SSH. **Never put a GitHub personal access token, SSH private key, or other secret in this README or in source control.**

## Repository layout

```text
src/app/                 Next.js pages, admin dashboard, and REST API routes
src/components/           Shared web and admin UI components
src/lib/                  Platform data, types, and helpers
server/ws-server.mjs      Development WebSocket demo server
android/                  Kotlin + Jetpack Compose client
public/                   Icons and image assets
```

## Scope and security notes

- This project is a salon booking/management app. It does **not** currently implement blockchain, wallets, smart contracts, or other Web3 functionality.
- Authentication, deployment configuration, database operations, and payment flows need a production security review before real-world use.
- Do not put API keys, passwords, customer records, SQLite files, Android local SDK settings, or SSH private keys in GitHub.

## Contributing

Issues and pull requests are welcome. Please avoid including credentials, personal data, generated build output, or database files in contributions.
