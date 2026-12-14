# تایما Android (Kotlin)

Kotlin + Jetpack Compose client for the Tiyma booking platform. Connects to the
platform over **three protocols**, behind one repository:

| Protocol | Transport | Used for |
|---|---|---|
| REST | Retrofit + OkHttp (`api/v1/*`) | initial load, creating bookings |
| WebSocket | OkHttp WebSocket (`ws://…:8787`) | live booking events, auto-reconnect |
| gRPC | grpc-kotlin + protobuf (`tiyma.proto`) | streaming booking feed (optional) |

## Run the backend first

```bash
# terminal 1 — web + REST API
cd <project-root> && npm run dev        # http://localhost:3100

# terminal 2 — WebSocket server
cd <project-root> && npm run ws         # ws://localhost:8787
```

## Build the app

Open `android/` in Android Studio (Ladybug or newer), let Gradle sync, then Run.
The checked-in Gradle wrapper manages the Gradle version; install/configure a compatible JDK 17
and Android SDK. From the CLI:

```bash
cd android && ./gradlew :app:assembleDebug
```

**Emulator vs device:** the configured API URL is `http://127.0.0.1:3100/` and the WS URL is `ws://127.0.0.1:8787`.
For an emulator, `127.0.0.1` refers to the emulator itself; use `10.0.2.2` (the host-machine alias).
On a physical device, use your computer's LAN IP or a USB reverse tunnel:

```kotlin
buildConfigField("String", "API_BASE_URL", "\"http://192.168.x.x:3100/\"")
buildConfigField("String", "WS_URL", "\"ws://192.168.x.x:8787\"")
```

For USB debugging, `adb reverse tcp:3100 tcp:3100` and `adb reverse tcp:8787 tcp:8787` can expose the host services to the device; configure the device URL as needed. Plain HTTP/WS is development-only. Use TLS behind a reverse proxy for production.

The Android client currently has incomplete parity and some mock-backed discovery content. The
prototype/demo payment flow is not connected to a payment provider; production use requires
additional backend/auth hardening, payment integration, and live-device verification.

## Project map

```
app/src/main/
├── proto/tiyma.proto                      # gRPC service + messages
├── AndroidManifest.xml
├── res/values/strings.xml                 # app name: Tiyma
└── java/ir/tiyma/app/               # Kotlin namespace
    ├── MainActivity.kt                    # Compose single-activity entry
    ├── data/
    │   ├── PlatformApi.kt                 # REST + session/token context
    │   ├── Domain.kt                      # demo domain models + samples
    │   └── Availability.kt                # working-hour helpers
    ├── ui/
    │   ├── AppViewModel.kt
    │   ├── designsystem/DesignSystem.kt   # theme, tokens, bilingual strings
    │   ├── theme/Color.kt                 # tonic & brass palette (matches web)
    │   ├── entry/ entry screens           # splash, onboarding, auth
    │   ├── main/MainScreen.kt             # shell + navigation
    │   ├── home/ home screens             # client/barber/admin home
    │   ├── booking/ booking flow          # reservation, checkout, detail
    │   ├── discover/ explore/ more/       # discovery and profile surfaces
    │   ├── manage/ misc/ social/          # dashboards, wallet, reels, stories
    │   └── map/BarberMapScreen.kt         # MapLibre map
    └── util/                              # Jalali date + QR helpers
```

## gRPC note

`tiyma.proto` is compiled by the `com.google.protobuf` gradle plugin into
`TiymaBookingGrpcKt` coroutine stubs. The app currently uses REST + WebSocket;
the generated gRPC stubs are available for a future streaming booking feed.
If you don't need them, remove the protobuf block and gRPC dependencies.

## Fonts

Bundle **Vazirmatn** (the web app's font) by dropping the TTFs into
`app/src/main/res/font/` and referencing the family in `ui/theme/Type.kt`.
Vazirmatn is SIL OFL licensed — free to bundle.
