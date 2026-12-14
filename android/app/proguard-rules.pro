# Tiyma Android — keep gRPC + serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.**
-keepclassmembers class app.tiyma.android.data.model.** { *** Companion; }
-keepclasseswithmembers class app.tiyma.android.data.model.** { kotlinx.serialization.KSerializer serializer(...); }
-keep class io.grpc.** { *; }
