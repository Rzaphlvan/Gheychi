package app.shears.android.ui.misc

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.shears.android.ui.designsystem.*
import app.shears.android.ui.theme.Brass
import app.shears.android.ui.theme.TonicGreen

private data class Notif(val icon: String, val title: String, val sub: String, val time: String, val unread: Boolean)

private val notifs = listOf(
    Notif("✅", "نوبت شما تایید شد", "رضا محمدی — فردا ۱۰:۳۰", "۵ دقیقه", true),
    Notif("🎁", "کد تخفیف جدید", "SHEARS20 — بیست درصد تخفیف", "۱ ساعت", true),
    Notif("💈", "استوری جدید", "مهدی اکبری استوری گذاشت", "۳ ساعت", false),
    Notif("💳", "پرداخت موفق", "۱۷۱,۰۰۰ تومان", "دیروز", false),
    Notif("⭐", "نظر شما ثبت شد", "ممنون از امتیاز شما", "۲ روز", false),
)

/** 15. Notifications. */
@Composable
fun NotificationsScreen(onBack: () -> Unit) {
    val s = LocalStrings.current
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            Text("اعلان‌ها", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
            Spacer(Modifier.weight(1f))
            Badge { Text("2") }
        }
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(notifs) { n ->
                Surface(
                    shape = RoundedCornerShape(Radius.md),
                    color = if (n.unread) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.5f) else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f),
                ) {
                    Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(42.dp).clip(CircleShape).background(MaterialTheme.colorScheme.surface), contentAlignment = Alignment.Center) { Text(n.icon, fontSize = 19.sp) }
                        Spacer(Modifier.width(Spacing.md))
                        Column(Modifier.weight(1f)) {
                            Text(n.title, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                            Text(n.sub, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Text(n.time, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
    }
}

/** 16. Discounts center. */
@Composable
fun DiscountsScreen(onBack: () -> Unit) {
    val s = LocalStrings.current
    val offers = listOf(
        Triple("SHEARS20", 20, "اولین رزرو شما"),
        Triple("FRI10", 10, "جمعه‌های شیرز"),
        Triple("FADE25", 25, "جشن تولد"),
        Triple("GROOM30", 30, "پکیج گرومینگ"),
    )
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            Text(s.discounts, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
        }
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
            items(offers) { (code, percent, label) ->
                Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.surface, shadowElevation = 3.dp) {
                    Row(Modifier.padding(Spacing.lg), verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            Modifier.size(64.dp).clip(RoundedCornerShape(Radius.md)).background(Brush.linearGradient(listOf(TonicGreen, Brass))),
                            contentAlignment = Alignment.Center,
                        ) { Text("$percent%", color = androidx.compose.ui.graphics.Color.White, fontWeight = FontWeight.Black, style = MaterialTheme.typography.titleLarge) }
                        Spacer(Modifier.width(Spacing.md))
                        Column(Modifier.weight(1f)) {
                            Text(label, fontWeight = FontWeight.Bold)
                            Surface(shape = RoundedCornerShape(Radius.sm), color = MaterialTheme.colorScheme.surfaceVariant) {
                                Text(code, Modifier.padding(horizontal = Spacing.sm, vertical = 2.dp), style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                            }
                        }
                        Icon(Icons.Filled.ContentCopy, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.primary)
                    }
                }
            }
        }
    }
}

/** 17. Wallet & payments. */
@Composable
fun WalletScreen(onBack: () -> Unit) {
    val s = LocalStrings.current
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            Text(s.wallet, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
        }
        Surface(
            shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.primary,
            modifier = Modifier.fillMaxWidth().padding(Spacing.md),
        ) {
            Column(Modifier.padding(Spacing.lg)) {
                Text("موجودی کیف پول", color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.85f))
                Text("۲,۴۵۰,۰۰۰ ${s.toman}", color = MaterialTheme.colorScheme.onPrimary, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Black)
                Spacer(Modifier.height(Spacing.md))
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                    AssistChip(onClick = {}, label = { Text("افزایش موجودی") }, leadingIcon = { Icon(Icons.Filled.Add, null, Modifier.size(15.dp)) })
                    AssistChip(onClick = {}, label = { Text("برداشت") }, leadingIcon = { Icon(Icons.Filled.Remove, null, Modifier.size(15.dp)) })
                }
            }
        }
        Text("تراکنش‌های اخیر", fontWeight = FontWeight.Bold, modifier = Modifier.padding(Spacing.md))
        LazyColumn(contentPadding = PaddingValues(horizontal = Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(listOf("💈 اصلاح مو — ۱۷۱,۰۰۰-" to "امروز", "💳 افزایش موجودی — ۵۰۰,۰۰۰+" to "دیروز", "✂️ خط‌گیری — ۹۰,۰۰۰-" to "۳ روز")) { (title, time) ->
                Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
                    Row(Modifier.fillMaxWidth().padding(Spacing.md), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(title, style = MaterialTheme.typography.bodyMedium)
                        Text(time, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
    }
}

/** 18. Settings. */
@Composable
fun SettingsScreen(onBack: () -> Unit) {
    val s = LocalStrings.current
    val themeState = LocalThemeState.current
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            Text(s.settings, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
        }
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            item {
                SettingCard(Icons.Filled.Language, s.language) {
                    Row {
                        FilterChip(selected = themeState.lang == AppLang.FA, onClick = { themeState.lang = AppLang.FA }, label = { Text("فارسی") })
                        Spacer(Modifier.width(Spacing.sm))
                        FilterChip(selected = themeState.lang == AppLang.EN, onClick = { themeState.lang = AppLang.EN }, label = { Text("English") })
                    }
                }
            }
            item {
                SettingCard(Icons.Filled.DarkMode, s.theme) {
                    Row {
                        FilterChip(selected = themeState.mode == AppMode.LIGHT, onClick = { themeState.mode = AppMode.LIGHT }, label = { Text(s.light) })
                        Spacer(Modifier.width(4.dp))
                        FilterChip(selected = themeState.mode == AppMode.DARK, onClick = { themeState.mode = AppMode.DARK }, label = { Text(s.dark) })
                        Spacer(Modifier.width(4.dp))
                        FilterChip(selected = themeState.mode == AppMode.SYSTEM, onClick = { themeState.mode = AppMode.SYSTEM }, label = { Text(s.system) })
                    }
                }
            }
            item { SettingCard(Icons.Filled.Notifications, "اعلان‌ها") { Switch(checked = true, onCheckedChange = {}) } }
            item { SettingCard(Icons.Filled.Lock, "حریم خصوصی") { Icon(Icons.Filled.ChevronLeft, null) } }
            item { SettingCard(Icons.Filled.Info, "درباره شیرز") { Text("v1.0.0", style = MaterialTheme.typography.labelSmall) } }
        }
    }
}

@Composable
private fun SettingCard(icon: ImageVector, title: String, trailing: @Composable () -> Unit) {
    Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, null, Modifier.size(20.dp), tint = MaterialTheme.colorScheme.primary)
            Spacer(Modifier.width(Spacing.md))
            Text(title, Modifier.weight(1f), fontWeight = FontWeight.Bold)
            trailing()
        }
    }
}
