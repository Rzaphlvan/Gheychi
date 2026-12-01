# قیچی Android (Kotlin)

Kotlin + Jetpack Compose client for the Gheychi booking platform. Connects to the
platform over **three protocols**, behind one repository:

| Protocol | Transport | Used for |
|---|---|---|
| REST | Retrofit + OkHttp (`api/v1/*`) | initial load, creating bookings |
| WebSocket | OkHttp WebSocket (`ws://…:8787`) | live booking events, auto-reconnect |
| gRPC | grpc-kotlin + protobuf (`gheychi.proto`) | streaming booking feed (optional) |

## Run the backend first

```bash
# terminal 1 — web + REST API
cd gheychi && npm run dev        # http://localhost:3100

# terminal 2 — WebSocket server
cd gheychi && npm run ws         # ws://localhost:8787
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
├── proto/gheychi.proto                    # gRPC service + messages
├── java/app/gheychi/android/
│   ├── GheychiApp.kt                      # Application + AppContainer
│   ├── MainActivity.kt                    # Compose entry point
│   ├── di/AppContainer.kt                 # manual DI (Retrofit, WS, gRPC)
│   ├── data/
│   │   ├── model/Models.kt                # kotlinx.serialization DTOs
│   │   ├── remote/GheychiApi.kt           # REST
│   │   ├── remote/GheychiSocket.kt        # WebSocket (+ backoff reconnect)
│   │   ├── remote/GrpcBookingClient.kt    # gRPC coroutine stubs
│   │   └── repository/BookingRepository.kt# single source of truth
│   └── ui/
│       ├── theme/                         # tonic & brass palette (matches web)
│       ├── screens/MainScreen.kt          # bookings, new booking, today
│       └── viewmodel/GheychiViewModel.kt  # StateFlow MVVM
```

## gRPC note

`gheychi.proto` is compiled by the `com.google.protobuf` gradle plugin into
`GheychiBookingGrpcKt` coroutine stubs. If you skip gRPC, delete
`GrpcBookingClient.kt` and the protobuf block/dependencies — REST + WebSocket
are fully functional without it.

## Fonts

Bundle **Vazirmatn** (the web app's font) by dropping the TTFs into
`app/src/main/res/font/` and referencing the family in `ui/theme/Type.kt`.
Vazirmatn is SIL OFL licensed — free to bundle.
