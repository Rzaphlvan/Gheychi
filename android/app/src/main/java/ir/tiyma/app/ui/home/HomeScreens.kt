package ir.tiyma.app.ui.home

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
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
import ir.tiyma.app.data.BookingRecord
import ir.tiyma.app.data.PlatformApi
import ir.tiyma.app.ui.barber.QrDialog
import ir.tiyma.app.ui.designsystem.*
import ir.tiyma.app.ui.theme.TiymaViolet
import ir.tiyma.app.ui.theme.TiymaBlue

/** Bookings list with a segmented status filter. */
@Composable
fun BookingsScreen(bookings: List<BookingRecord>, onBookingClick: (String) -> Unit = {}, onCancel: (String, (String?) -> Unit) -> Unit = { _, done -> done(null) }, onRefresh: () -> Unit = {}, error: String? = null, loading: Boolean = false) {
    val s = LocalStrings.current
    var filter by remember { mutableStateOf(0) }
    var actionError by remember { mutableStateOf<String?>(null) }
    var canceling by remember { mutableStateOf<String?>(null) }
    val filtered = when (filter) {
        0 -> bookings.filter { it.status == BookingRecord.Status.UPCOMING }
        1 -> bookings.filter { it.status == BookingRecord.Status.DONE }
        else -> bookings.filter { it.status == BookingRecord.Status.CANCELLED }
    }
    val listState = rememberLazyListState()
    Column(Modifier.fillMaxSize().padding(horizontal = Spacing.md)) {
        Row(Modifier.fillMaxWidth().padding(top = Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(s.myBookings, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Black)
                Text("مدیریت و پیگیری رزروهای شما", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Surface(shape = RoundedCornerShape(Radius.pill), color = MaterialTheme.colorScheme.primary.copy(alpha = 0.1f)) {
                Text(
                    "${bookings.size}",
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                    fontWeight = FontWeight.Bold,
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
            IconButton(onClick = onRefresh, enabled = !loading) {
                if (loading) CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp)
                else Icon(Icons.Filled.Refresh, contentDescription = "به‌روزرسانی نوبت‌ها", tint = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        Spacer(Modifier.height(Spacing.md))

        // Segmented control
        Surface(
            shape = RoundedCornerShape(Radius.pill),
            color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.7f),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Row(Modifier.padding(4.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                listOf(s.upcoming, s.past, s.cancelled).forEachIndexed { i, label ->
                    val selected = filter == i
                    Surface(
                        shape = RoundedCornerShape(Radius.pill),
                        color = if (selected) MaterialTheme.colorScheme.surface else androidx.compose.ui.graphics.Color.Transparent,
                        shadowElevation = if (selected) 2.dp else 0.dp,
                        modifier = Modifier.weight(1f).clip(RoundedCornerShape(Radius.pill)).clickable { filter = i },
                    ) {
                        Text(
                            label,
                            modifier = Modifier.padding(vertical = 8.dp),
                            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                            color = if (selected) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }

        Spacer(Modifier.height(Spacing.md))
        error?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
        actionError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
        LazyColumn(state = listState, modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            if (loading && bookings.isEmpty()) items(3) { SkeletonPost() }
            else if (filtered.isEmpty()) item { EmptyState("✂️", if (bookings.isEmpty()) "هنوز نوبتی ندارید" else "نوبتی در این دسته نیست") }
            items(filtered, key = { it.id }) { b ->
                Surface(
                    shape = RoundedCornerShape(Radius.md),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.6f)),
                    shadowElevation = 1.dp,
                    modifier = Modifier.fillMaxWidth().clickable { onBookingClick(b.id) },
                ) {
                    Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            Modifier.size(46.dp).clip(RoundedCornerShape(Radius.sm))
                                .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.1f)),
                            contentAlignment = Alignment.Center,
                        ) { Icon(Icons.Filled.ContentCut, null, tint = MaterialTheme.colorScheme.primary) }
                        Spacer(Modifier.width(Spacing.md))
                        Column(Modifier.weight(1f)) {
                            Text(b.serviceName, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                            Text("${b.barberName} · ${b.date} · ${b.time}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(b.code, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            StatusPill(b.status)
                            Spacer(Modifier.height(4.dp))
                            Text("${"%,d".format(b.priceToman)}", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                            if (b.status == BookingRecord.Status.UPCOMING) TextButton(onClick = { canceling = b.id; onCancel(b.id) { error -> actionError = error; canceling = null; if (error == null) onRefresh() } }, enabled = canceling != b.id) { Text(if (canceling == b.id) "در حال لغو…" else "لغو نوبت", color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.labelSmall) }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun StatusPill(status: BookingRecord.Status) {
    val (bg, fg, labelFa) = when (status) {
        BookingRecord.Status.UPCOMING -> Triple(MaterialTheme.colorScheme.primary.copy(alpha = 0.12f), MaterialTheme.colorScheme.primary, "آینده")
        BookingRecord.Status.DONE -> Triple(MaterialTheme.colorScheme.surfaceVariant, MaterialTheme.colorScheme.onSurfaceVariant, "انجام شد")
        BookingRecord.Status.CANCELLED -> Triple(MaterialTheme.colorScheme.errorContainer, MaterialTheme.colorScheme.onErrorContainer, "لغو شد")
    }
    Surface(shape = RoundedCornerShape(Radius.pill), color = bg) {
        Text(labelFa, color = fg, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp))
    }
}

/** Profile: identity card, wallet, quick actions, settings (language + theme). */
@Composable
fun ProfileScreen(roleName: String, onNavigate: (String) -> Unit = {}) {
    val s = LocalStrings.current
    val themeState = LocalThemeState.current
    val isStaff = PlatformApi.userRole in setOf("SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "BARBER", "RECEPTIONIST", "ACCOUNTANT")
    var showQr by remember { mutableStateOf(false) }
    val user = PlatformApi.lastUser
    val userName = user?.optString("name")?.takeIf { it.isNotBlank() } ?: "کاربر تایما"
    val userContact = user?.optString("phone")?.takeIf { it.isNotBlank() }
        ?: user?.optString("email")?.takeIf { it.isNotBlank() }
        ?: user?.optString("username")?.takeIf { it.isNotBlank() }
        ?: "حساب کاربری شما"

    LazyColumn(
        contentPadding = PaddingValues(Spacing.md),
        verticalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
                Text("حساب کاربری", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Black)

                // Identity card — tonic gradient with TiymaViolet avatar ring
                Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.primary) {
                    Box(
                        Modifier.fillMaxWidth()
                            .background(Brush.linearGradient(listOf(TiymaBlue, TiymaBlue.copy(alpha = 0.78f))))
                            .padding(Spacing.lg),
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                Modifier.size(66.dp).clip(CircleShape)
                                    .background(Brush.linearGradient(listOf(TiymaViolet, TiymaViolet.copy(alpha = 0.65f)))),
                                contentAlignment = Alignment.Center,
                            ) {
                                Box(Modifier.size(58.dp).clip(CircleShape).background(TiymaBlue), contentAlignment = Alignment.Center) {
                                    Text("✂️", fontSize = 28.sp)
                                }
                            }
                            Spacer(Modifier.width(Spacing.md))
                            Column(Modifier.weight(1f)) {
                                Text(userName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black, color = MaterialTheme.colorScheme.onPrimary)
                                Text(userContact, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.78f))
                                Spacer(Modifier.height(Spacing.xs))
                                Surface(shape = RoundedCornerShape(Radius.pill), color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.16f)) {
                                    Text(roleName, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onPrimary, modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp))
                                }
                            }
                            Icon(Icons.Filled.ChevronLeft, null, tint = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.75f))
                        }
                    }
                }
            }
        }

        // wallet card
        item {
            Surface(
                shape = RoundedCornerShape(Radius.lg),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.6f)),
            ) {
                Column(Modifier.padding(Spacing.lg)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            Modifier.size(34.dp).clip(RoundedCornerShape(11.dp))
                                .background(TiymaViolet.copy(alpha = 0.16f)),
                            contentAlignment = Alignment.Center,
                        ) { Icon(Icons.Filled.AccountBalanceWallet, null, tint = TiymaViolet, modifier = Modifier.size(18.dp)) }
                        Spacer(Modifier.width(Spacing.sm))
                        Text(s.wallet, color = MaterialTheme.colorScheme.onSurface, fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.height(Spacing.sm))
                    Text("۲,۴۵۰,۰۰۰ ${s.toman}", color = MaterialTheme.colorScheme.onSurface, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Black)
                    Spacer(Modifier.height(Spacing.sm))
                    Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                        AssistChip(onClick = {}, label = { Text(s.payOnline) }, leadingIcon = { Icon(Icons.Filled.CreditCard, null, Modifier.size(16.dp)) })
                        AssistChip(onClick = { showQr = true }, label = { Text(s.qrCode) }, leadingIcon = { Icon(Icons.Filled.QrCode, null, Modifier.size(16.dp)) })
                    }
                }
            }
        }

        if (isStaff) item {
            QuickCard(Icons.Filled.Store, "انتخاب شعبه فعال", Modifier.fillMaxWidth()) { onNavigate("branches") }
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                QuickCard(Icons.Filled.DateRange, s.bookings, Modifier.weight(1f)) { onNavigate("bookings") }
                QuickCard(Icons.Filled.LocalOffer, s.discounts, Modifier.weight(1f)) { onNavigate("discounts") }
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                QuickCard(Icons.Filled.Notifications, "اعلان‌ها", Modifier.weight(1f)) { onNavigate("notifications") }
                QuickCard(Icons.Filled.BarChart, "مدیریت یکپارچه", Modifier.weight(1f)) { onNavigate("platformManage") }
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                QuickCard(Icons.Filled.AccountBalanceWallet, s.wallet, Modifier.weight(1f)) { onNavigate("wallet") }
                QuickCard(Icons.Filled.Settings, s.settings, Modifier.weight(1f)) { onNavigate("settings") }
            }
        }

        // settings
        item {
            Surface(
                shape = RoundedCornerShape(Radius.md),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.6f)),
            ) {
                Column(Modifier.padding(Spacing.md)) {
                    Text(s.settings, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(Spacing.sm))
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.Language, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.width(Spacing.sm))
                            Text(s.language)
                        }
                        Row {
                            FilterChip(selected = themeState.lang == AppLang.FA, onClick = { themeState.lang = AppLang.FA }, label = { Text("فارسی") })
                            Spacer(Modifier.width(Spacing.sm))
                            FilterChip(selected = themeState.lang == AppLang.EN, onClick = { themeState.lang = AppLang.EN }, label = { Text("English") })
                        }
                    }
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.DarkMode, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.width(Spacing.sm))
                            Text(s.theme)
                        }
                        Row {
                            FilterChip(selected = themeState.mode == AppMode.LIGHT, onClick = { themeState.mode = AppMode.LIGHT }, label = { Text(s.light) })
                            Spacer(Modifier.width(4.dp))
                            FilterChip(selected = themeState.mode == AppMode.DARK, onClick = { themeState.mode = AppMode.DARK }, label = { Text(s.dark) })
                            Spacer(Modifier.width(4.dp))
                            FilterChip(selected = themeState.mode == AppMode.SYSTEM, onClick = { themeState.mode = AppMode.SYSTEM }, label = { Text(s.system) })
                        }
                    }
                }
            }
        }
    }

    if (showQr) QrDialog("https://tiyma.ir/u/me", s.qrCode, onDismiss = { showQr = false })
}

@Composable
private fun QuickCard(icon: ImageVector, label: String, modifier: Modifier = Modifier, onClick: () -> Unit = {}) {
    Surface(
        shape = RoundedCornerShape(Radius.md),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.6f)),
        modifier = modifier.clickable(onClick = onClick),
    ) {
        Column(Modifier.padding(Spacing.md), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                Modifier.size(42.dp).clip(RoundedCornerShape(14.dp))
                    .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.1f)),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, null, Modifier.size(21.dp), tint = MaterialTheme.colorScheme.primary) }
            Spacer(Modifier.height(Spacing.sm))
            Text(label, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
        }
    }
}
