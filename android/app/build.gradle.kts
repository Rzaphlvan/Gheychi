import com.google.protobuf.gradle.id

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
    id("com.google.protobuf")
}

val gheychiApiBaseUrl = providers.gradleProperty("gheychiApiBaseUrl").orElse("http://127.0.0.1:3100/").get()
val gheychiWsUrl = providers.gradleProperty("gheychiWsUrl").orElse("ws://127.0.0.1:8787").get()

android {
    namespace = "app.shears.android"
    compileSdk = 34
    buildToolsVersion = "36.0.0"

    defaultConfig {
        applicationId = "apk.gheychi.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        // Data-layer endpoints. The launcher passes device-reachable URLs for USB or emulator.
        buildConfigField("String", "API_BASE_URL", "\"$gheychiApiBaseUrl\"")
        buildConfigField("String", "WS_URL", "\"$gheychiWsUrl\"")
        buildConfigField("String", "GRPC_HOST", "\"127.0.0.1\"")
        buildConfigField("int", "GRPC_PORT", "9090")
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

// gRPC / protobuf codegen (proto files live in app/src/main/proto)
// NOTE: must be at the project level — not inside android { }.
protobuf {
    protoc { artifact = "com.google.protobuf:protoc:4.28.2" }
    plugins {
        // grpc-java base stubs (required by the Kotlin stubs)
        id("grpc") { artifact = "io.grpc:protoc-gen-grpc-java:1.68.1" }
        // grpc-kotlin coroutine stubs
        id("grpckt") { artifact = "io.grpc:protoc-gen-grpc-kotlin:1.4.1:jdk8@jar" }
    }
    generateProtoTasks {
        all().forEach { task ->
            task.plugins {
                id("grpc")
                id("grpckt")
            }
            task.builtins {
                id("java")
                id("kotlin")
            }
        }
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.09.03")
    implementation(composeBom)

    // ── AndroidX / Compose ────────────────────────────────────
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.6")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.6")
    implementation("androidx.navigation:navigation-compose:2.8.2")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    debugImplementation("androidx.compose.ui:ui-tooling")
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
    androidTestImplementation("androidx.test:runner:1.6.2")

    // ── REST (Retrofit + OkHttp) ──────────────────────────────
    implementation("com.squareup.retrofit2:retrofit:2.11.0")
    implementation("com.jakewharton.retrofit:retrofit2-kotlinx-serialization-converter:1.0.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("com.squareup.okhttp3:logging-interceptor:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")

    // ── Real media (Coil image loading) ───────────────────────
    implementation("io.coil-kt:coil-compose:2.7.0")

    // ── Map (MapLibre GL — self-hosted map.sahab.site tiles) ──
    implementation("org.maplibre.gl:android-sdk:11.7.1")

    // ── QR codes ─────────────────────────────────────────────
    implementation("com.google.zxing:core:3.5.3")

    // ── WebSocket lives in OkHttp (no extra dep) ──────────────

    // ── gRPC (grpc-kotlin) ────────────────────────────────────
    implementation("io.grpc:grpc-kotlin-stub:1.4.1")
    implementation("io.grpc:grpc-okhttp:1.68.1")
    // grpc-protobuf provides io.grpc.protobuf.ProtoFileDescriptorSupplier etc.
    // used by the generated GheychiBookingGrpc.java stubs — must be present.
    implementation("io.grpc:grpc-protobuf:1.68.1")
    implementation("io.grpc:grpc-stub:1.68.1")
    // Full protobuf runtime (the generated stubs use descriptors).
    // protobuf-javalite must NOT be here — it conflicts with grpc-protobuf's
    // protobuf-java (duplicate com.google.protobuf classes).
    implementation("com.google.protobuf:protobuf-java:4.28.2")
    implementation("com.google.protobuf:protobuf-kotlin:4.28.2")
    // Generated Java stubs use @javax.annotation.Generated (not in JDK 11+)
    compileOnly("javax.annotation:javax.annotation-api:1.3.2")
}
