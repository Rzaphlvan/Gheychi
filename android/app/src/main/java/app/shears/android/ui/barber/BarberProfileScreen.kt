package app.shears.android.ui.barber

import androidx.compose.animation.*
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import app.shears.android.data.Barber
import app.shears.android.data.PlatformApi
import app.shears.android.ui.designsystem.*
import app.shears.android.ui.media.Avatar
import app.shears.android.ui.media.PhotoBox
import app.shears.android.ui.theme.Brass
import app.shears.android.ui.theme.TonicGreen
import app.shears.android.util.QrCode

@Composable
fun BarberProfileScreen(
    barberId: String,
    isFollowing: Boolean,
    onFollow: () -> Unit,
    onBook: () -> Unit,
    onOpenStory: () -> Unit,
    onOpenGallery: (String) -> Unit,
    onOpenReels: () -> Unit,
    onBack: () -> Unit,
) {
    val s = LocalStrings.current
    var barberState by remember(barberId) { mutableStateOf<Barber?>(null) }
    var loading by remember(barberId) { mutableStateOf(true) }
    var error by remember(barberId) { mutableStateOf<String?>(null) }
    LaunchedEffect(barberId, PlatformApi.salonId, PlatformApi.branchId) {
        loading = true; error = null
        try { barberState = PlatformApi.barber(barberId); if (barberState == null) error = "آرایشگر در داده‌های این سالن پیدا نشد." }
        catch (e: Exception) { error = e.message ?: "اطلاعات آرایشگر از سرور دریافت نشد." }
        finally { loading = false }
    }
    if (barberState == null) {
        Column(Modifier.fillMaxSize().padding(Spacing.lg), verticalArrangement = Arrangement.spacedBy(Spacing.md), horizontalAlignment = Alignment.CenterHorizontally) {
            if (loading) CircularProgressIndicator() else Text(error ?: "اطلاعات آرایشگر موجود نیست.", color = MaterialTheme.colorScheme.error)
            if (!loading) OutlinedButton(onClick = onBack) { Text("بازگشت به فهرست") }
        }
        return
    }
    val b = barberState!!
    val barber = b
    var tab by remember { mutableStateOf(0) }
    var showQr by remember { mutableStateOf(false) }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        // ── hero header ────────────────────────────────────────
        Box(
            Modifier.fillMaxWidth().height(230.dp)
                .background(Brush.verticalGradient(listOf(TonicGreen, TonicGreen.copy(alpha = 0.7f)))),
        ) {
            IconButton(onClick = onBack, Modifier.statusBarsPadding()) {
                Icon(Icons.Filled.ArrowForward, null, tint = Color.White) // RTL back
            }
            IconButton(onClick = { showQr = true }, Modifier.statusBarsPadding().align(Alignment.TopStart)) {
                Icon(Icons.Filled.QrCode, null, tint = Color.White)
            }
            Column(
                Modifier.align(Alignment.BottomStart).padding(Spacing.md),
                horizontalAlignment = Alignment.Start,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Avatar(b.avatarUrl, b.avatarEmoji, Modifier.size(76.dp))
                    Spacer(Modifier.width(Spacing.md))
                    Column {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(b.name, color = Color.White, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
                            if (b.verified) {
                                Spacer(Modifier.width(4.dp))
                                Icon(Icons.Filled.Verified, null, Modifier.size(18.dp), tint = Brass)
                            }
                        }
                        Text(b.shop, color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
        }

        // ── stats + follow ─────────────────────────────────────
        Row(
            Modifier.fillMaxWidth().padding(Spacing.md),
            horizontalArrangement = Arrangement.SpaceEvenly,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Stat("${b.posts}", s.posts)
            Stat(b.followers, s.followers)
            Stat("${b.rating}", "★")
            AnimatedContent(targetState = isFollowing, label = "follow") { following ->
                Button(
                    onClick = onFollow,
                    shape = RoundedCornerShape(Radius.pill),
                    colors = if (following) ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.surfaceVariant,
                        contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                    ) else ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary),
                ) {
                    Icon(if (following) Icons.Filled.Check else Icons.Filled.PersonAdd, null, Modifier.size(16.dp))
                    Spacer(Modifier.width(Spacing.xs))
                    Text(if (following) s.following else s.follow, fontWeight = FontWeight.Bold)
                }
            }
        }

        // ── stories ring row ───────────────────────────────────
        Text(
            s.stories, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(horizontal = Spacing.md),
        )
        LazyRow(
            contentPadding = PaddingValues(Spacing.md),
            horizontalArrangement = Arrangement.spacedBy(Spacing.md),
        ) {
            items(b.stories, key = { it.id }) { st ->
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.clickable(onClick = onOpenStory)) {
                    Box(
                        Modifier.size(64.dp).clip(CircleShape)
                            .then(
                                if (st.seen) Modifier.background(MaterialTheme.colorScheme.outlineVariant)
                                else Modifier.background(Brush.sweepGradient(listOf(Brass, TonicGreen, Brass)))
                            ),
                        contentAlignment = Alignment.Center,
                    ) {
                        Avatar(st.photoUrl, st.emoji, Modifier.size(58.dp))
                    }
                    Spacer(Modifier.height(4.dp))
                    Text(st.title, style = MaterialTheme.typography.labelSmall)
                }
            }
        }

        // ── discount chips ─────────────────────────────────────
        if (b.discounts.isNotEmpty()) {
            LazyRow(
                contentPadding = PaddingValues(horizontal = Spacing.md),
                horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
            ) {
                items(b.discounts) { d ->
                    Surface(
                        shape = RoundedCornerShape(Radius.sm),
                        color = MaterialTheme.colorScheme.secondaryContainer,
                    ) {
                        Row(Modifier.padding(horizontal = Spacing.md, vertical = Spacing.sm)) {
                            Icon(Icons.Filled.LocalOffer, null, Modifier.size(14.dp), tint = MaterialTheme.colorScheme.onSecondaryContainer)
                            Spacer(Modifier.width(Spacing.xs))
                            Text(
                                "${d.label} · ${d.percent}% ${s.off} · ${d.code}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSecondaryContainer,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(Spacing.md))

        // ── tabs: gallery | reels | about ──────────────────────
        TabRow(selectedTabIndex = tab, containerColor = MaterialTheme.colorScheme.surface) {
            listOf(s.gallery, s.reels, s.about).forEachIndexed { i, label ->
                Tab(selected = tab == i, onClick = { tab = i }, text = { Text(label) })
            }
        }

        when (tab) {
            0 -> LazyVerticalGrid(
                columns = GridCells.Fixed(3),
                modifier = Modifier.height(320.dp).padding(Spacing.sm),
                horizontalArrangement = Arrangement.spacedBy(4.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                items(b.gallery, key = { it.id }) { g ->
                    Box(Modifier.aspectRatio(1f).clip(RoundedCornerShape(Radius.sm)).clickable { onOpenGallery(g.id) }) {
                        PhotoBox(g.photoUrl, Modifier.fillMaxSize(), g.emoji)
                        Row(
                            Modifier.align(Alignment.BottomStart).padding(4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Icon(Icons.Filled.Favorite, null, Modifier.size(11.dp), tint = Color.White)
                            Text("${g.likes}", color = Color.White, fontSize = 10.sp)
                        }
                    }
                }
            }
            1 -> LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                modifier = Modifier.height(320.dp).padding(Spacing.sm),
                horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
                verticalArrangement = Arrangement.spacedBy(Spacing.sm),
            ) {
                items(b.reels, key = { it.id }) { r ->
                    Box(
                        Modifier.aspectRatio(0.62f).clip(RoundedCornerShape(Radius.sm)).clickable(onClick = onOpenReels)
                            .background(Brush.verticalGradient(listOf(TonicGreen, Brass.copy(alpha = 0.6f)))),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(r.emoji, fontSize = 40.sp)
                        Icon(Icons.Filled.PlayArrow, null, Modifier.size(36.dp), tint = Color.White)
                        Column(Modifier.align(Alignment.BottomStart).padding(6.dp)) {
                            Text(r.caption, color = Color.White, style = MaterialTheme.typography.labelSmall)
                            Text("▶ ${r.views}", color = Color.White.copy(alpha = 0.85f), fontSize = 10.sp)
                        }
                    }
                }
            }
            else -> Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                Text(b.bio, style = MaterialTheme.typography.bodyMedium)
                Spacer(Modifier.height(Spacing.sm))
                Text(s.socials, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                SocialRow(Icons.Filled.Share, "Instagram", b.instagram)
                SocialRow(Icons.Filled.Send, "Telegram", b.telegram)
                SocialRow(Icons.Filled.Phone, "WhatsApp", b.whatsapp)
                Spacer(Modifier.height(Spacing.sm))
                Text(s.discounts, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                b.discounts.forEach { d ->
                    Text("• ${d.label}: ${d.percent}% — ${d.code}", style = MaterialTheme.typography.bodySmall)
                }
            }
        }

        Spacer(Modifier.height(90.dp))
    }

    // ── book FAB ──────────────────────────────────────────────
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
        Button(
            onClick = onBook,
            shape = RoundedCornerShape(Radius.pill),
            modifier = Modifier.padding(Spacing.lg).height(56.dp).fillMaxWidth(0.85f),
        ) {
            Icon(Icons.Filled.DateRange, null)
            Spacer(Modifier.width(Spacing.sm))
            Text(s.bookNow, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        }
    }

    if (showQr) QrDialog("https://gheychi.app/b/${barber.id}", "${barber.name} — ${barber.shop}", onDismiss = { showQr = false })
}

@Composable
private fun Stat(value: String, label: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Black)
        Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun SocialRow(icon: androidx.compose.ui.graphics.vector.ImageVector, name: String, handle: String) {
    Row(
        Modifier.fillMaxWidth().padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.primary)
        Spacer(Modifier.width(Spacing.sm))
        Text(name, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Bold)
        Spacer(Modifier.width(Spacing.sm))
        Text(handle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
fun QrDialog(content: String, title: String, onDismiss: () -> Unit) {
    val s = LocalStrings.current
    val bitmap = remember(content) { QrCode.encode(content, 480) }
    Dialog(onDismissRequest = onDismiss) {
        Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.surface) {
            Column(Modifier.padding(Spacing.xl), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
                Spacer(Modifier.height(Spacing.md))
                if (bitmap != null) {
                    androidx.compose.foundation.Image(
                        bitmap = bitmap.asImageBitmap(), contentDescription = s.qrCode,
                        modifier = Modifier.size(220.dp),
                    )
                }
                Spacer(Modifier.height(Spacing.md))
                Button(onClick = onDismiss, shape = RoundedCornerShape(Radius.pill)) { Text(s.share) }
            }
        }
    }
}
