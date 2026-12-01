package app.shears.android.ui.discover

import androidx.compose.foundation.clickable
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.shears.android.data.Barber
import app.shears.android.ui.designsystem.*
import app.shears.android.ui.theme.Brass
import app.shears.android.ui.theme.TonicGreen

/** Instagram-style discover feed: stories row + posts + reels. */
@Composable
fun DiscoverScreen(
    onBarberClick: (Barber) -> Unit,
    onStoryClick: (Barber) -> Unit,
    onGalleryClick: (Barber, String) -> Unit,
    onReelsClick: () -> Unit,
    appLoading: Boolean = false,
    barbers: List<Barber> = emptyList(),
) {
    val s = LocalStrings.current
    LazyColumn(
        contentPadding = PaddingValues(vertical = Spacing.md),
        verticalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        // stories
        item {
            LazyRow(
                contentPadding = PaddingValues(horizontal = Spacing.md),
                horizontalArrangement = Arrangement.spacedBy(Spacing.md),
            ) {
                items(barbers, key = { it.id }) { b ->
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier.clickable { onStoryClick(b) },
                    ) {
                        Box(
                            Modifier.size(66.dp).clip(CircleShape)
                                .background(Brush.sweepGradient(listOf(Brass, TonicGreen, Brass))),
                            contentAlignment = Alignment.Center,
                        ) {
                            Box(
                                Modifier.size(59.dp).clip(CircleShape).background(MaterialTheme.colorScheme.surface),
                                contentAlignment = Alignment.Center,
                            ) { Text(b.avatarEmoji, fontSize = 25.sp) }
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(b.name, style = MaterialTheme.typography.labelSmall, maxLines = 1)
                    }
                }
            }
        }

        // posts feed (with shimmer skeletons while loading)
        if (appLoading) {
            items(3) { SkeletonPost(Modifier.padding(horizontal = Spacing.md)) }
        } else if (barbers.isEmpty()) {
            item { EmptyState("✂️", "آرایشگری از API دریافت نشد. اتصال یا شعبه انتخاب‌شده را بررسی کنید.") }
        } else {
        items(barbers, key = { it.id }) { b ->
            Surface(
                shape = RoundedCornerShape(Radius.lg),
                color = MaterialTheme.colorScheme.surface,
                shadowElevation = 2.dp,
                modifier = Modifier.fillMaxWidth().padding(horizontal = Spacing.md)
                    .clip(RoundedCornerShape(Radius.lg)).clickable { onBarberClick(b) },
            ) {
                Column {
                    Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            Modifier.size(38.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer),
                            contentAlignment = Alignment.Center,
                        ) { Text(b.avatarEmoji, fontSize = 17.sp) }
                        Spacer(Modifier.width(Spacing.sm))
                        Column(Modifier.weight(1f)) {
                            Text(b.name, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                            Text(b.shop, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Icon(Icons.Filled.MoreVert, null)
                    }
                    Box(
                        Modifier.fillMaxWidth().height(120.dp).clickable { onBarberClick(b) }
                            .background(Brush.linearGradient(listOf(TonicGreen.copy(alpha = 0.16f), Brass.copy(alpha = 0.18f)))),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text("محتوای گالری برای این آرایشگر هنوز در API موجود نیست.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.Favorite, null, tint = MaterialTheme.colorScheme.error)
                        Spacer(Modifier.width(Spacing.md))
                        Icon(Icons.Filled.ChatBubbleOutline, null)
                        Spacer(Modifier.width(Spacing.md))
                        Icon(Icons.Filled.Share, null)
                        Spacer(Modifier.weight(1f))
                        Icon(Icons.Filled.Bookmark, null)
                    }
                    Text(b.bio.ifBlank { b.specialties.joinToString(" · ") }, Modifier.padding(horizontal = Spacing.md), style = MaterialTheme.typography.bodyMedium)
                    Text(b.specialties.joinToString(" · ").ifBlank { "آرایشگر" }, Modifier.padding(horizontal = Spacing.md, vertical = 4.dp), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        }

        // reels strip
        item {
            Row(
                Modifier.fillMaxWidth().clickable(onClick = onReelsClick).padding(horizontal = Spacing.md),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(s.reels, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                Text("مشاهده همه", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
            }
        }
        item {
            if (barbers.isNotEmpty()) Text("ویدیو و استوری هنوز در API این پروژه ارائه نمی‌شود.", Modifier.padding(horizontal = Spacing.md), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}
