// Top-level build file — Gheychi Android (Kotlin + Jetpack Compose)
plugins {
    id("com.android.application") version "8.13.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.serialization") version "2.0.21" apply false
    id("com.google.protobuf") version "0.9.4" apply false
    id("io.github.yubyf.maven-offline") version "1.0.4"
}

// Mirror remote Maven repos to ./maven-offline once (`gradlew fetchMavens`),
// then build fully offline: `gradlew :app:assembleDebug --offline`.
mavenOffline {
    maven(
        "https://repo.huaweicloud.com/repository/maven/",
        "https://maven.aliyun.com/repository/google",
        "https://maven.aliyun.com/repository/central",
        "https://maven.aliyun.com/repository/gradle-plugin",
        "https://repo1.maven.org/maven2/"
    )
    includeClasspath = true
}
