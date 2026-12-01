# Gheychi Android — keep gRPC + serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**
-keepclassmembers class app.gheychi.android.data.model.** { *** Companion; }
-keepclasseswithmembers class app.gheychi.android.data.model.** { kotlinx.serialization.KSerializer serializer(...); }
-keep class io.grpc.** { *; }
