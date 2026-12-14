package ir.tiyma.app.ui.more

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ir.tiyma.app.data.MockData
import ir.tiyma.app.data.PlatformApi
import ir.tiyma.app.data.PlatformApi.array
import ir.tiyma.app.ui.designsystem.*
import ir.tiyma.app.ui.theme.TiymaViolet
import ir.tiyma.app.ui.theme.SuccessGreen
import ir.tiyma.app.ui.theme.TiymaBlue
import kotlinx.coroutines.launch

// ═══════════════════════════════════════════════════════════════
//  Activity pack 24–50 — shared templates + compact screens
// ═══════════════════════════════════════════════════════════════

/** Shared screen scaffold: RTL back header + content list. */
@Composable
fun ScreenScaffold(title: String, onBack: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
        }
        content()
    }
}

@Composable
private fun ListRow(icon: ImageVector, title: String, sub: String = "", onClick: () -> Unit = {}) {
    Surface(
        shape = RoundedCornerShape(Radius.md),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
        modifier = Modifier.fillMaxWidth().padding(horizontal = Spacing.md, vertical = 4.dp).clickable(onClick = onClick),
    ) {
        Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, null, Modifier.size(20.dp), tint = MaterialTheme.colorScheme.primary)
            Spacer(Modifier.width(Spacing.md))
            Column(Modifier.weight(1f)) {
                Text(title, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                if (sub.isNotBlank()) Text(sub, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Icon(Icons.Filled.ChevronLeft, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

// 24. Favorites
@Composable
fun FavoritesScreen(onBack: () -> Unit, onBarber: (String) -> Unit) {
    ScreenScaffold("علاقه‌مندی‌ها", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(MockData.barbers.take(3)) { b ->
                ListRow(Icons.Filled.Favorite, b.name, b.shop) { onBarber(b.id) }
            }
        }
    }
}

// 25. Reviews
@Composable
fun ReviewsScreen(onBack: () -> Unit, onWrite: () -> Unit) {
    ScreenScaffold("نظرات و امتیازها", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                    Text("۴.۸", style = MaterialTheme.typography.displaySmall, fontWeight = FontWeight.Black, color = MaterialTheme.colorScheme.secondary)
                    Column { repeat(5) { Icon(Icons.Filled.Star, null, Modifier.size(14.dp), tint = TiymaViolet) } }
                    Text("۱۲۸ نظر", style = MaterialTheme.typography.labelMedium)
                }
                Spacer(Modifier.height(Spacing.md))
                Button(onClick = onWrite, shape = RoundedCornerShape(Radius.pill)) { Text("ثبت نظر جدید") }
            }
            items(listOf("امیر" to "عالی بود، فید تمیز", "محمد" to "وقت‌شناسی خوب", "سینا" to "سالن تمیز و مرتب")) { (n, c) ->
                Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
                    Row(Modifier.padding(Spacing.md)) {
                        Box(Modifier.size(36.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer), contentAlignment = Alignment.Center) { Text(n.first().toString()) }
                        Spacer(Modifier.width(Spacing.md))
                        Column { Text(n, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall); Text(c, style = MaterialTheme.typography.bodySmall) }
                    }
                }
            }
        }
    }
}

// 26. Write review
@Composable
fun ReviewWriteScreen(onBack: () -> Unit) {
    val s = LocalStrings.current
    var stars by remember { mutableStateOf(4) }
    var text by remember { mutableStateOf("") }
    ScreenScaffold("ثبت نظر", onBack) {
        Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                (1..5).forEach { i ->
                    Icon(
                        if (i <= stars) Icons.Filled.Star else Icons.Filled.StarOutline, null,
                        Modifier.size(36.dp).clip(CircleShape).clickable { stars = i },
                        tint = TiymaViolet,
                    )
                }
            }
            OutlinedTextField(text, { text = it }, label = { Text("نظر شما") }, modifier = Modifier.fillMaxWidth().height(140.dp), shape = RoundedCornerShape(Radius.md))
            Button(onClick = onBack, shape = RoundedCornerShape(Radius.md), modifier = Modifier.fillMaxWidth().height(52.dp)) { Text(s.confirm) }
        }
    }
}

// 27. Addresses
@Composable
fun AddressesScreen(onBack: () -> Unit) {
    ScreenScaffold("آدرس‌های من", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(listOf("خانه — تهرانپارس، خ. گلبرگ" to "۰۹۱۲۱۱۱۲۲۳۳", "محل کار — ونک، خ. ملاصدرا" to "۰۹۱۲۴۴۴۵۵۶۶")) { (a, p) ->
                ListRow(Icons.Filled.LocationOn, a, p)
            }
            item { OutlinedButton(onClick = {}, Modifier.fillMaxWidth().padding(horizontal = Spacing.md), shape = RoundedCornerShape(Radius.md)) { Text("+ افزودن آدرس") } }
        }
    }
}

// 28. Invite friends
@Composable
fun InviteFriendsScreen(onBack: () -> Unit) {
    ScreenScaffold("دعوت از دوستان", onBack) {
        Column(Modifier.padding(Spacing.lg), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.size(120.dp).clip(CircleShape).background(Brush.linearGradient(listOf(TiymaBlue, TiymaViolet))), contentAlignment = Alignment.Center) { Text("🎁", fontSize = 52.sp) }
            Spacer(Modifier.height(Spacing.lg))
            Text("۵۰,۰۰۰ تومان هدیه برای هر دوست", fontWeight = FontWeight.Black, style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center)
            Spacer(Modifier.height(Spacing.sm))
            Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant) {
                Text("GHECHI-INVITE", Modifier.padding(horizontal = Spacing.xl, vertical = Spacing.md), fontWeight = FontWeight.Black, style = MaterialTheme.typography.titleMedium)
            }
            Spacer(Modifier.height(Spacing.lg))
            Button(onClick = onBack, shape = RoundedCornerShape(Radius.pill), modifier = Modifier.fillMaxWidth().height(52.dp)) { Icon(Icons.Filled.Share, null); Spacer(Modifier.width(Spacing.sm)); Text("اشتراک‌گذاری کد") }
        }
    }
}

// 29. Help / FAQ
@Composable
fun HelpFaqScreen(onBack: () -> Unit) {
    ScreenScaffold("راهنما و سوالات", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(listOf("چگونه نوبت رزرو کنم؟" to "از صفحه آرایشگر، دکمه رزرو نوبت را بزنید.", "امکان لغو نوبت هست؟" to "تا ۲ ساعت قبل از نوبت امکان لغو رایگان است.", "پرداخت چگونه است؟" to "آنلاین، کارت به کارت، نقدی یا کیف پول.")) { (q, a) ->
                var open by remember { mutableStateOf(false) }
                Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f), modifier = Modifier.fillMaxWidth().clickable { open = !open }) {
                    Column(Modifier.padding(Spacing.md)) {
                        Row { Text(q, modifier = Modifier.weight(1f), fontWeight = FontWeight.Bold); Icon(if (open) Icons.Filled.ExpandLess else Icons.Filled.ExpandMore, null) }
                        if (open) { Spacer(Modifier.height(Spacing.sm)); Text(a, style = MaterialTheme.typography.bodySmall) }
                    }
                }
            }
        }
    }
}

// 30. Terms
@Composable
fun TermsScreen(onBack: () -> Unit) {
    ScreenScaffold("قوانین و حریم خصوصی", onBack) {
        Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
            listOf(
                "۱. شرایط استفاده" to "استفاده از تایما به معنای پذیرش قوانین است.",
                "۲. حریم خصوصی" to "اطلاعات شما نزد ما محفوظ است و به اشتراک گذاشته نمی‌شود.",
                "۳. لغو نوبت" to "لغو رایگان تا ۲ ساعت قبل از نوبت ممکن است.",
                "۴. پرداخت" to "کلیه پرداخت‌ها از طریق درگاه‌های معتبر انجام می‌شود.",
            ).forEach { (h, b) -> Text(h, fontWeight = FontWeight.Black, style = MaterialTheme.typography.titleSmall); Text(b, style = MaterialTheme.typography.bodySmall) }
        }
    }
}

// 31. Chat support
@Composable
fun ChatSupportScreen(onBack: () -> Unit) {
    val msgs = listOf(false to "سلام! چطور کمکتون کنم؟ 🙌", true to "سلام، نوبتم رو می‌خوام جابه‌جا کنم", false to "حتما! کد نوبت رو بفرمایید ✂️")
    ScreenScaffold("پشتیبانی", onBack) {
        Column(Modifier.weight(1f).padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            msgs.forEach { (me, m) ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = if (me) Arrangement.Start else Arrangement.End) {
                    Surface(
                        shape = RoundedCornerShape(Radius.md),
                        color = if (me) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant,
                    ) {
                        Text(m, Modifier.padding(Spacing.md), color = if (me) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField("", {}, placeholder = { Text("پیام…") }, shape = RoundedCornerShape(Radius.pill), modifier = Modifier.weight(1f))
            Spacer(Modifier.width(Spacing.sm))
            FilledIconButton(onClick = {}) { Icon(Icons.Filled.Send, null) }
        }
    }
}

// 32. Notification settings
@Composable
fun NotificationSettingsScreen(onBack: () -> Unit) {
    ScreenScaffold("تنظیمات اعلان‌ها", onBack) {
        var states by remember { mutableStateOf(listOf(true, true, false, true)) }
        val labels = listOf("یادآوری نوبت", "تخفیف‌ها و پیشنهادات", "استوری آرایشگران", "اعلان‌های سیستم")
        Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            labels.forEachIndexed { i, l ->
                Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
                    Row(Modifier.fillMaxWidth().padding(Spacing.md), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text(l, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                        Switch(checked = states[i], onCheckedChange = { states = states.toMutableList().also { l2 -> l2[i] = it } })
                    }
                }
            }
        }
    }
}

// 33. Barber earnings
@Composable
fun BarberEarningsScreen(onBack: () -> Unit) {
    ScreenScaffold("درآمد و تراکنش‌ها", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
            item {
                Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.primary) {
                    Column(Modifier.padding(Spacing.lg)) {
                        Text("درآمد این ماه", color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.85f))
                        Text("۴۸,۲۰۰,۰۰۰ تومان", color = MaterialTheme.colorScheme.onPrimary, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Black)
                        Spacer(Modifier.height(Spacing.md))
                        Row(Modifier.fillMaxWidth().height(70.dp), horizontalArrangement = Arrangement.SpaceEvenly, verticalAlignment = Alignment.Bottom) {
                            listOf(0.5f, 0.8f, 0.6f, 1f, 0.7f, 0.9f, 0.65f).forEach { h ->
                                Box(Modifier.width(16.dp).fillMaxHeight(h).clip(RoundedCornerShape(4.dp)).background(TiymaViolet))
                            }
                        }
                    }
                }
            }
            items(listOf("اصلاح مو — ۱۷۱,۰۰۰+" to "امروز", "خط‌گیری — ۹۰,۰۰۰+" to "امروز", "رنگ مو — ۴۸۰,۰۰۰+" to "دیروز", "برداشت به کارت — ۵,۰۰۰,۰۰۰-" to "۳ روز")) { (t, d) ->
                ListRow(Icons.Filled.AccountBalanceWallet, t, d)
            }
        }
    }
}

// 34. Barber clients
@Composable
fun BarberClientsScreen(onBack: () -> Unit, onClient: () -> Unit) {
    ScreenScaffold("مشتریان من", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(listOf("امیرحسین رضایی" to "۱۲ نوبت", "محمد قاسمی" to "۸ نوبت", "سینا احمدی" to "۵ نوبت", "رضا موسوی" to "۳ نوبت")) { (n, c) ->
                ListRow(Icons.Filled.Person, n, c, onClient)
            }
        }
    }
}

// 35. Barber services management
@Composable
fun BarberServicesScreen(onBack: () -> Unit) {
    ScreenScaffold("مدیریت خدمات", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(MockData.services) { sv ->
                Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
                    Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(sv.nameFa, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                            Text("${sv.durationMin} دقیقه · ${"%,d".format(sv.priceToman)} تومان", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Switch(checked = true, onCheckedChange = {})
                    }
                }
            }
        }
    }
}

// 36. Admin finance
@Composable
fun AdminFinanceScreen(onBack: () -> Unit) {
    ScreenScaffold("مالی و تسویه", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                    listOf("درآمد ناخالص" to "۴۸.۲M", "سهم آرایشگران" to "۳۶.۱M", "سهم پلتفرم" to "۱۲.1M").forEach { (t, v) ->
                        Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f), modifier = Modifier.weight(1f)) {
                            Column(Modifier.padding(Spacing.md)) { Text(t, style = MaterialTheme.typography.labelSmall); Text(v, fontWeight = FontWeight.Black) }
                        }
                    }
                }
            }
            items(listOf("تسویه رضا محمدی — ۸,۴۰۰,۰۰۰" to "در انتظار", "تسویه مهدی اکبری — ۱۲,۱۰۰,۰۰۰" to "انجام شد", "تسویه کریم رستمی — ۵,۹۰۰,۰۰۰" to "انجام شد")) { (t, st) ->
                ListRow(Icons.Filled.AccountBalance, t, st)
            }
        }
    }
}

// 37. Admin coupons
@Composable
fun AdminCouponsScreen(onBack: () -> Unit) {
    ScreenScaffold("کدهای تخفیف", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            item { FilledTonalButton(onClick = {}, Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md)) { Text("+ کد جدید") } }
            items(listOf("TIYMA20" to "۲۰٪ · ۱۴۲ استفاده", "FRI10" to "۱۰٪ · ۸۹ استفاده", "FADE25" to "۲۵٪ · ۴۱ استفاده", "GROOM30" to "۳۰٪ · ۱۲ استفاده")) { (c, d) ->
                ListRow(Icons.Filled.LocalOffer, c, d)
            }
        }
    }
}

// 38. Admin audit log
@Composable
fun AdminAuditScreen(onBack: () -> Unit) {
    ScreenScaffold("گزارش فعالیت", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            items(listOf("admin ورود به سیستم" to "۱۱:۲۰", "تغییر قیمت خدمات توسط رضا محمدی" to "۱۰:۴۵", "لغو نوبت GH-2035" to "۰۹:۳۰", "ثبت کاربر جدید" to "۰۸:۱۵")) { (t, time) ->
                Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(t, style = MaterialTheme.typography.bodySmall)
                    Text(time, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}

// 39. Role select
@Composable
fun RoleSelectScreen(onPick: (String) -> Unit) {
    Column(Modifier.fillMaxSize().statusBarsPadding().padding(Spacing.xl), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Text("نقش خود را انتخاب کنید", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Black)
        Spacer(Modifier.height(Spacing.xl))
        listOf(Triple("👤", "مشتری", "client"), Triple("💈", "آرایشگر", "barber"), Triple("📊", "مدیر", "admin")).forEach { (e, label, r) ->
            Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.surfaceVariant, modifier = Modifier.fillMaxWidth().padding(vertical = Spacing.sm).clickable { onPick(r) }) {
                Row(Modifier.padding(Spacing.lg), verticalAlignment = Alignment.CenterVertically) {
                    Text(e, fontSize = 28.sp); Spacer(Modifier.width(Spacing.md)); Text(label, fontWeight = FontWeight.Black, style = MaterialTheme.typography.titleMedium)
                }
            }
        }
    }
}

// 40. Salon gallery
@Composable
fun SalonGalleryScreen(onBack: () -> Unit) {
    ScreenScaffold("گالری سالن", onBack) {
        LazyVerticalGrid(columns = GridCells.Fixed(3), contentPadding = PaddingValues(Spacing.sm), horizontalArrangement = Arrangement.spacedBy(4.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            items(MockData.barbers.first().gallery) { g ->
                Box(Modifier.aspectRatio(1f).clip(RoundedCornerShape(Radius.sm)).background(Brush.linearGradient(listOf(TiymaBlue.copy(alpha = 0.25f), TiymaViolet.copy(alpha = 0.3f)))), contentAlignment = Alignment.Center) { Text(g.emoji, fontSize = 32.sp) }
            }
        }
    }
}

// 41. Photo viewer
@Composable
fun PhotoViewerScreen(onBack: () -> Unit) {
    Box(Modifier.fillMaxSize().background(Color.Black)) {
        Text("💈", fontSize = 140.sp, modifier = Modifier.align(Alignment.Center))
        IconButton(onClick = onBack, Modifier.align(Alignment.TopEnd).statusBarsPadding().padding(Spacing.md)) { Icon(Icons.Filled.Close, null, tint = Color.White) }
    }
}

// 42. Service detail
@Composable
fun ServiceDetailScreen(onBack: () -> Unit, onBook: () -> Unit) {
    val sv = MockData.services.first()
    ScreenScaffold(sv.nameFa, onBack) {
        Column(Modifier.padding(Spacing.lg), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
            Box(Modifier.fillMaxWidth().height(180.dp).clip(RoundedCornerShape(Radius.lg)).background(Brush.linearGradient(listOf(TiymaBlue, TiymaViolet))), contentAlignment = Alignment.Center) { Text("✂️", fontSize = 72.sp) }
            Text("اصلاح کلاسیک با قیچی و تیغ، شستشو و استایلینگ.", style = MaterialTheme.typography.bodyMedium)
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                listOf("مدت" to "${sv.durationMin} دقیقه", "قیمت" to "${"%,d".format(sv.priceToman)} تومان").forEach { (l, v) ->
                    Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant, modifier = Modifier.weight(1f)) { Column(Modifier.padding(Spacing.md)) { Text(l, style = MaterialTheme.typography.labelSmall); Text(v, fontWeight = FontWeight.Bold) } }
                }
            }
            Button(onClick = onBook, shape = RoundedCornerShape(Radius.pill), modifier = Modifier.fillMaxWidth().height(52.dp)) { Text("رزرو این خدمت") }
        }
    }
}

// 43. Before / after
@Composable
fun BeforeAfterScreen(onBack: () -> Unit) {
    ScreenScaffold("قبل و بعد", onBack) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
            listOf("قبل" to "🧑‍🦱", "بعد" to "💇‍♂️").forEach { (label, e) ->
                Box(Modifier.weight(1f).height(240.dp).clip(RoundedCornerShape(Radius.lg)).background(Brush.verticalGradient(listOf(MaterialTheme.colorScheme.surfaceVariant, MaterialTheme.colorScheme.primaryContainer))), contentAlignment = Alignment.Center) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) { Text(e, fontSize = 64.sp); Text(label, fontWeight = FontWeight.Black) }
                }
            }
        }
    }
}

// 44. Loyalty
@Composable
fun LoyaltyScreen(onBack: () -> Unit) {
    ScreenScaffold("باشگاه مشتریان", onBack) {
        Column(Modifier.padding(Spacing.lg), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.size(130.dp).clip(CircleShape).background(Brush.linearGradient(listOf(TiymaViolet, TiymaBlue))), contentAlignment = Alignment.Center) { Text("🏆", fontSize = 56.sp) }
            Spacer(Modifier.height(Spacing.lg))
            Text("۱,۲۴۰ امتیاز", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Black)
            Text("سطح طلایی", color = TiymaViolet, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(Spacing.lg))
            LinearProgressIndicator(progress = { 0.62f }, modifier = Modifier.fillMaxWidth().height(12.dp).clip(RoundedCornerShape(Radius.pill)), color = TiymaViolet)
            Spacer(Modifier.height(Spacing.sm))
            Text("۷۶۰ امتیاز تا سطح الماس", style = MaterialTheme.typography.labelMedium)
        }
    }
}

// 45. Reminder settings
@Composable
fun ReminderScreen(onBack: () -> Unit) {
    ScreenScaffold("یادآوری نوبت", onBack) {
        Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            listOf("۲۴ ساعت قبل", "۳ ساعت قبل", "۱ ساعت قبل").forEachIndexed { i, l ->
                Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)) {
                    Row(Modifier.fillMaxWidth().padding(Spacing.md), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text(l, fontWeight = FontWeight.Bold); Switch(checked = i < 2, onCheckedChange = {})
                    }
                }
            }
        }
    }
}

// 46. Staff schedule
@Composable
fun StaffScheduleScreen(onBack: () -> Unit) {
    ScreenScaffold("برنامه همکاران", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(MockData.barbers.take(4)) { b ->
                ListRow(Icons.Filled.Person, b.name, "شنبه تا چهارشنبه · ۱۰ تا ۲۰")
            }
        }
    }
}

// 47. Branch select
@Composable
fun BranchSelectScreen(onBack: () -> Unit, onBranchSelected: (String, String) -> Unit = { id, salonId -> PlatformApi.selectBranch(id, salonId) }) {
    var branches by remember { mutableStateOf<List<org.json.JSONObject>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var message by remember { mutableStateOf<String?>(null) }
    var selectedId by remember { mutableStateOf(PlatformApi.branchId) }
    val scope = rememberCoroutineScope()
    LaunchedEffect(PlatformApi.salonId, PlatformApi.branchId) {
        try {
            branches = PlatformApi.branchOptions().filter { it.optString("salonId") == PlatformApi.salonId }
            selectedId = PlatformApi.branchId
            if (branches.isEmpty()) error = "برای این سالن شعبه‌ای در دسترس نیست."
        } catch (e: Exception) { error = e.message ?: "شعبه‌ها دریافت نشدند." }
        finally { loading = false }
    }
    ScreenScaffold("انتخاب شعبه", onBack) {
        LazyColumn(contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            item { Text("شعبه انتخاب‌شده برای نوبت‌گیری و مدیریت در سرور ذخیره می‌شود.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
            if (loading) item { CircularProgressIndicator(Modifier.padding(Spacing.md)) }
            error?.let { item { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) } }
            message?.let { item { Text(it, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.bodySmall) } }
            items(branches, key = { it.optString("id") }) { branch ->
                val id = branch.optString("id")
                val current = selectedId == id
                Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f), modifier = Modifier.fillMaxWidth().clickable { selectedId = id }) {
                    Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.Business, null, tint = if (current) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant)
                        Spacer(Modifier.width(Spacing.md))
                        Column(Modifier.weight(1f)) {
                            Text(branch.optString("name"), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                            Text("${branch.optString("address")} · ${branch.optString("phone")}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        if (current) Icon(Icons.Filled.CheckCircle, "شعبه فعال", tint = MaterialTheme.colorScheme.primary)
                    }
                }
            }
            item {
                Button(enabled = !loading && branches.any { it.optString("id") == selectedId }, onClick = {
                    val branch = branches.firstOrNull { it.optString("id") == selectedId } ?: return@Button
                    onBranchSelected(selectedId, branch.optString("salonId", PlatformApi.salonId))
                    message = "شعبه فعال تغییر کرد."
                    scope.launch { runCatching { PlatformApi.catalog() }.onFailure { error = it.message ?: "اطلاعات شعبه دریافت نشد." } }
                }, modifier = Modifier.fillMaxWidth()) { Text("انتخاب این شعبه") }
            }
        }
    }
}

// 48. Product shop
@Composable
fun ProductShopScreen(onBack: () -> Unit, onProduct: () -> Unit) {
    ScreenScaffold("فروشگاه", onBack) {
        LazyVerticalGrid(columns = GridCells.Fixed(2), contentPadding = PaddingValues(Spacing.md), horizontalArrangement = Arrangement.spacedBy(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
            items(listOf("واکس مو" to "۲۵۰,۰۰۰", "شامپو مردانه" to "۱۸۰,۰۰۰", "ادکلن" to "۸۹۰,۰۰۰", "کرم اصلاح" to "۱۲۰,۰۰۰")) { (n, p) ->
                Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f), modifier = Modifier.clickable(onClick = onProduct)) {
                    Column(Modifier.padding(Spacing.md), horizontalAlignment = Alignment.CenterHorizontally) {
                        Box(Modifier.fillMaxWidth().height(110.dp).clip(RoundedCornerShape(Radius.sm)).background(Brush.linearGradient(listOf(TiymaBlue.copy(alpha = 0.2f), TiymaViolet.copy(alpha = 0.25f)))), contentAlignment = Alignment.Center) { Text("🧴", fontSize = 40.sp) }
                        Spacer(Modifier.height(Spacing.sm)); Text(n, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall); Text("$p تومان", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                    }
                }
            }
        }
    }
}

// 49. Product detail
@Composable
fun ProductDetailScreen(onBack: () -> Unit) {
    ScreenScaffold("واکس مو", onBack) {
        Column(Modifier.padding(Spacing.lg), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
            Box(Modifier.fillMaxWidth().height(220.dp).clip(RoundedCornerShape(Radius.lg)).background(Brush.linearGradient(listOf(TiymaBlue.copy(alpha = 0.3f), TiymaViolet.copy(alpha = 0.35f)))), contentAlignment = Alignment.Center) { Text("🧴", fontSize = 90.sp) }
            Text("واکس موی مات با ماندگاری بالا", fontWeight = FontWeight.Black, style = MaterialTheme.typography.titleLarge)
            Text("۲۵۰,۰۰۰ تومان", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Black, style = MaterialTheme.typography.titleMedium)
            Button(onClick = onBack, shape = RoundedCornerShape(Radius.pill), modifier = Modifier.fillMaxWidth().height(52.dp)) { Text("افزودن به سبد") }
        }
    }
}

// 50. Feedback / support ticket
@Composable
fun FeedbackScreen(onBack: () -> Unit) {
    var text by remember { mutableStateOf("") }
    ScreenScaffold("انتقادات و پیشنهادات", onBack) {
        Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
            OutlinedTextField(text, { text = it }, label = { Text("نظر شما") }, modifier = Modifier.fillMaxWidth().height(160.dp), shape = RoundedCornerShape(Radius.md))
            Button(onClick = onBack, shape = RoundedCornerShape(Radius.md), modifier = Modifier.fillMaxWidth().height(52.dp)) { Text("ارسال") }
        }
    }
}
