package app.shears.android.ui.manage

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.shears.android.data.Barber
import app.shears.android.data.BookingRecord
import app.shears.android.data.MockData
import app.shears.android.ui.designsystem.*
import app.shears.android.ui.theme.Brass
import app.shears.android.ui.theme.SuccessGreen
import app.shears.android.ui.theme.TonicGreen

// ─────────────────────────────────────────────────────────────
//  Role dashboards — barber (19-20) + admin (21-23)
// ─────────────────────────────────────────────────────────────

@Composable
fun BarberDashboardScreen(bookings: List<BookingRecord>, loading: Boolean = false, error: String? = null, onRefresh: () -> Unit = {}, onBack: () -> Unit) {
    val s = LocalStrings.current
    val todayBookings = bookings.filter { it.status == BookingRecord.Status.UPCOMING }
    val revenue = bookings.filter { it.status == BookingRecord.Status.DONE }.sumOf { it.priceToman }
    LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, contentDescription = "بازگشت") }
                Text(s.dashboard, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black, modifier = Modifier.weight(1f))
                IconButton(onClick = onRefresh) { Icon(Icons.Filled.Refresh, contentDescription = "تازه‌سازی داده‌ها") }
            }
        }
        item {
            Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.primary) {
                Column(Modifier.padding(Spacing.lg)) {
                    Text("درآمد امروز", color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.85f))
                    Text("${"%,d".format(revenue)} ${s.toman}", color = MaterialTheme.colorScheme.onPrimary, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Black)
                    Spacer(Modifier.height(Spacing.md))
                    Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                        MiniStat(todayBookings.size.toString(), "نوبت آینده", Modifier.weight(1f))
                        MiniStat(bookings.size.toString(), "کل نوبت‌ها", Modifier.weight(1f))
                        MiniStat("${bookings.count { it.status == BookingRecord.Status.DONE }}", "انجام‌شده", Modifier.weight(1f))
                    }
                }
            }
        }
        item { Text("نوبت‌های امروز", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium) }
        if (loading) item { CircularProgressIndicator(Modifier.padding(Spacing.md)) }
        error?.let { item { Text(it, color = MaterialTheme.colorScheme.error) } }
        if (!loading && bookings.isEmpty()) item { Text("هنوز نوبتی از سرور دریافت نشده است.", color = MaterialTheme.colorScheme.onSurfaceVariant) }
        items(bookings, key = { it.id }) { b ->
            Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
                Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(44.dp).clip(RoundedCornerShape(Radius.sm)).background(MaterialTheme.colorScheme.primaryContainer), contentAlignment = Alignment.Center) {
                        Icon(Icons.Filled.Person, null, tint = MaterialTheme.colorScheme.primary)
                    }
                    Spacer(Modifier.width(Spacing.md))
                    Column(Modifier.weight(1f)) {
                        Text(b.customerName, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                        Text("${b.serviceName} · ${b.time}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text("${"%,d".format(b.priceToman)}", fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
fun BarberScheduleScreen(onBack: () -> Unit) {
    val s = LocalStrings.current
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            Text("تقویم نوبت‌ها", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
        }
        LazyRow(contentPadding = PaddingValues(horizontal = Spacing.md), horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(listOf("شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه")) { d ->
                Surface(shape = RoundedCornerShape(Radius.md), color = if (d == "شنبه") MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant) {
                    Column(Modifier.padding(horizontal = Spacing.md, vertical = Spacing.sm), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(d, style = MaterialTheme.typography.labelSmall, color = if (d == "شنبه") MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant)
                        Text("۸", fontWeight = FontWeight.Black, color = if (d == "شنبه") MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface)
                    }
                }
            }
        }
        Spacer(Modifier.height(Spacing.md))
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(MockData.timeSlots.take(8)) { t ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(t, fontWeight = FontWeight.Bold, modifier = Modifier.width(56.dp), style = MaterialTheme.typography.labelLarge)
                    Surface(
                        shape = RoundedCornerShape(Radius.sm),
                        color = if (t.hashCode() % 3 == 0) MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f) else MaterialTheme.colorScheme.primaryContainer,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(
                            if (t.hashCode() % 3 == 0) "— خالی —" else "نوبت رزرو شده",
                            Modifier.padding(Spacing.md),
                            style = MaterialTheme.typography.bodySmall,
                            color = if (t.hashCode() % 3 == 0) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onPrimaryContainer,
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun AdminDashboardScreen(bookings: List<BookingRecord>, barbers: List<Barber>, loading: Boolean = false, error: String? = null, onRefresh: () -> Unit = {}, onBack: () -> Unit) {
    val s = LocalStrings.current
    val revenue = bookings.filter { it.status == BookingRecord.Status.DONE }.sumOf { it.priceToman }
    val pendingCount = bookings.count { it.status == BookingRecord.Status.UPCOMING }
    LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, contentDescription = "بازگشت") }
                Text(s.dashboard, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black, modifier = Modifier.weight(1f))
                IconButton(onClick = onRefresh) { Icon(Icons.Filled.Refresh, contentDescription = "تازه‌سازی داده‌ها") }
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                KpiCard("درآمد ثبت‌شده", "${"%,d".format(revenue)}", "تومان", Icons.Filled.TrendingUp, SuccessGreen, Modifier.weight(1f))
                KpiCard("نوبت‌های آینده", pendingCount.toString(), "API", Icons.Filled.DateRange, TonicGreen, Modifier.weight(1f))
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                KpiCard("آرایشگرها", barbers.size.toString(), "سالن", Icons.Filled.People, Brass, Modifier.weight(1f))
                KpiCard("نوبت‌ها", bookings.size.toString(), "API", Icons.Filled.Cancel, MaterialTheme.colorScheme.error, Modifier.weight(1f))
            }
        }
        item {
            if (loading) LinearProgressIndicator(Modifier.fillMaxWidth())
            error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            if (!loading && bookings.isEmpty()) Text("داده‌ای از API برای این شعبه دریافت نشده است.", color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        item {
            // revenue bar chart
            Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
                Column(Modifier.padding(Spacing.lg)) {
                    Text("درآمد هفتگی", fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(Spacing.md))
                    Row(
                        Modifier.fillMaxWidth().height(120.dp),
                        horizontalArrangement = Arrangement.SpaceEvenly,
                        verticalAlignment = Alignment.Bottom,
                    ) {
                        val dailyCounts: List<Int> = bookings.groupBy { it.date }.values.toList().takeLast(7).map { dayBookings -> dayBookings.sumOf { it.priceToman } }
                        val maxDaily: Int = dailyCounts.maxOrNull()?.coerceAtLeast(1) ?: 1
                        (dailyCounts.ifEmpty { listOf(0) }).forEach { amount ->
                            val h = (amount.toFloat() / maxDaily).coerceAtLeast(0.05f)
                            Box(
                                Modifier.width(22.dp).fillMaxHeight(h).clip(RoundedCornerShape(topStart = 6.dp, topEnd = 6.dp))
                                    .background(Brush.verticalGradient(listOf(TonicGreen, Brass))),
                            )
                        }
                    }
                    Spacer(Modifier.height(Spacing.sm))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                        listOf("ش", "ی", "د", "س", "چ", "پ", "ج").forEach { Text(it, style = MaterialTheme.typography.labelSmall) }
                    }
                }
            }
        }
        item { Text("آرایشگرهای برتر", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium) }
        items(barbers, key = { it.id }) { b ->
            Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
                Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(40.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer), contentAlignment = Alignment.Center) { Text(b.avatarEmoji, fontSize = 17.sp) }
                    Spacer(Modifier.width(Spacing.md))
                    Column(Modifier.weight(1f)) {
                        Text(b.name, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                        Text(b.specialties.joinToString(" · ").ifBlank { "آرایشگر" }, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.Star, null, Modifier.size(14.dp), tint = Brass)
                        Text("${b.rating}", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
fun AdminManageScreen(onBack: () -> Unit) {
    val s = LocalStrings.current
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            Text(s.manage, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
            Spacer(Modifier.weight(1f))
            FilledIconButton(onClick = {}) { Icon(Icons.Filled.Add, null) }
        }
        Row(Modifier.padding(horizontal = Spacing.md), horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            listOf("آرایشگران", "مشتریان", "خدمات", "شعبه‌ها").forEachIndexed { i, t ->
                FilterChip(selected = i == 0, onClick = {}, label = { Text(t) })
            }
        }
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(MockData.barbers) { b ->
                Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
                    Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(42.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer), contentAlignment = Alignment.Center) { Text(b.avatarEmoji, fontSize = 18.sp) }
                        Spacer(Modifier.width(Spacing.md))
                        Column(Modifier.weight(1f)) {
                            Text(b.name, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                            Text("${b.shop} · ${b.followers}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Switch(checked = b.verified, onCheckedChange = {})
                    }
                }
            }
        }
    }
}

@Composable
fun AdminReportsScreen(onBack: () -> Unit) {
    val s = LocalStrings.current
    LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
                Text("گزارش‌ها", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
            }
        }
        item {
            Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
                Column(Modifier.padding(Spacing.lg)) {
                    Text("ترکیب خدمات", fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(Spacing.md))
                    Row(Modifier.fillMaxWidth().height(20.dp), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                        listOf(0.35f to TonicGreen, 0.25f to Brass, 0.2f to SuccessGreen, 0.12f to MaterialTheme.colorScheme.tertiary, 0.08f to MaterialTheme.colorScheme.outline)
                            .forEach { (w, c) -> Box(Modifier.weight(w).fillMaxHeight().clip(RoundedCornerShape(4.dp)).background(c)) }
                    }
                    Spacer(Modifier.height(Spacing.md))
                    listOf("اصلاح مو ۳۵٪" to TonicGreen, "ریش ۲۵٪" to Brass, "خط‌گیری ۲۰٪" to SuccessGreen, "رنگ ۱۲٪" to MaterialTheme.colorScheme.tertiary, "سایر ۸٪" to MaterialTheme.colorScheme.outline)
                        .forEach { (label, c) ->
                            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(vertical = 2.dp)) {
                                Box(Modifier.size(10.dp).clip(CircleShape).background(c))
                                Spacer(Modifier.width(Spacing.sm))
                                Text(label, style = MaterialTheme.typography.labelMedium)
                            }
                        }
                }
            }
        }
        item {
            Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
                Column(Modifier.padding(Spacing.lg)) {
                    Text("رضایت مشتریان", fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(Spacing.md))
                    listOf("۵ ستاره" to 0.72f, "۴ ستاره" to 0.18f, "۳ ستاره" to 0.06f, "زیر ۳" to 0.04f).forEach { (label, v) ->
                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(vertical = 3.dp)) {
                            Text(label, Modifier.width(64.dp), style = MaterialTheme.typography.labelSmall)
                            LinearProgressIndicator(
                                progress = { v },
                                modifier = Modifier.weight(1f).height(10.dp).clip(RoundedCornerShape(Radius.pill)),
                                color = Brass, trackColor = MaterialTheme.colorScheme.surface,
                            )
                            Spacer(Modifier.width(Spacing.sm))
                            Text("${(v * 100).toInt()}%", style = MaterialTheme.typography.labelSmall)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun MiniStat(value: String, label: String, modifier: Modifier = Modifier) {
    Surface(shape = RoundedCornerShape(Radius.sm), color = Color.White.copy(alpha = 0.15f), modifier = modifier) {
        Column(Modifier.padding(Spacing.sm), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(value, color = Color.White, fontWeight = FontWeight.Black)
            Text(label, color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.labelSmall)
        }
    }
}

@Composable
private fun KpiCard(title: String, value: String, delta: String, icon: ImageVector, accent: Color, modifier: Modifier = Modifier) {
    Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f), modifier = modifier) {
        Column(Modifier.padding(Spacing.md)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(icon, null, Modifier.size(16.dp), tint = accent)
                Spacer(Modifier.width(Spacing.xs))
                Text(title, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Spacer(Modifier.height(Spacing.sm))
            Text(value, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
            Text(delta, style = MaterialTheme.typography.labelSmall, color = accent, fontWeight = FontWeight.Bold)
        }
    }
}
