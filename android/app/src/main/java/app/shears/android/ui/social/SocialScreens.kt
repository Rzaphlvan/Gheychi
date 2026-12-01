package app.shears.android.ui.social

import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.VerticalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.ui.viewinterop.AndroidView
import android.net.Uri
import android.widget.VideoView
import app.shears.android.ui.media.FullscreenPhoto
import app.shears.android.ui.media.PhotoBox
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
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.shears.android.data.MockData
import app.shears.android.ui.designsystem.*
import app.shears.android.ui.theme.Brass
import app.shears.android.ui.theme.TonicGreen
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** 8. Stories viewer — full screen with progress bars (Instagram-style). */
@Composable
fun StoriesViewerScreen(barberId: String, onDone: () -> Unit) {
    val b = MockData.barberById(barberId)
    var index by remember { mutableStateOf(0) }
    val progress = remember { Animatable(0f) }

    LaunchedEffect(index) {
        progress.snapTo(0f)
        launch { progress.animateTo(1f, tween(5000, easing = LinearEasing)) }
        delay(5000)
        if (index < b.stories.lastIndex) index++ else onDone()
    }

    Box(
        Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(TonicGreen, Color.Black)))
            .pointerInput(Unit) {
                detectHorizontalDragGestures { _, drag ->
                    if (drag < -30 && index < b.stories.lastIndex) index++
                    if (drag > 30 && index > 0) index--
                }
            },
    ) {
        Column(Modifier.fillMaxSize().statusBarsPadding().padding(Spacing.sm)) {
            // segmented progress
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp), modifier = Modifier.fillMaxWidth()) {
                b.stories.forEachIndexed { i, _ ->
                    LinearProgressIndicator(
                        progress = { if (i < index) 1f else if (i == index) progress.value else 0f },
                        modifier = Modifier.weight(1f).height(3.dp).clip(RoundedCornerShape(Radius.pill)),
                        color = Color.White,
                        trackColor = Color.White.copy(alpha = 0.3f),
                    )
                }
            }
            Spacer(Modifier.height(Spacing.sm))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.size(40.dp).clip(CircleShape).background(Brass),
                    contentAlignment = Alignment.Center,
                ) { Text(b.avatarEmoji, fontSize = 18.sp) }
                Spacer(Modifier.width(Spacing.sm))
                Text(b.name, color = Color.White, fontWeight = FontWeight.Bold)
                Spacer(Modifier.weight(1f))
                IconButton(onClick = onDone) { Icon(Icons.Filled.Close, null, tint = Color.White) }
            }
        }
        PhotoBox(
            b.stories[index].photoUrl,
            Modifier.fillMaxSize(),
            b.stories[index].emoji,
        )
        Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.55f), Color.Transparent))))
        Text(
            b.stories[index].title,
            Modifier.align(Alignment.BottomStart).statusBarsPadding().padding(Spacing.xl),
            color = Color.White,
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold,
        )
    }
}

/** 9. Reels — full-screen vertical pager. */
@Composable
fun ReelsScreen(onBack: () -> Unit) {
    val s = LocalStrings.current
    val reels = MockData.barbers.flatMap { it.reels }
    val pager = rememberPagerState { reels.size }

    Box(Modifier.fillMaxSize()) {
        VerticalPager(state = pager, Modifier.fillMaxSize()) { i ->
            val r = reels[i]
            var videoReady by remember(r.id) { mutableStateOf(false) }
            var videoFailed by remember(r.id) { mutableStateOf(false) }
            Box(
                Modifier.fillMaxSize().background(
                    Brush.verticalGradient(
                        listOf(
                            TonicGreen.copy(alpha = 0.85f), Brass.copy(alpha = 0.75f), Color.Black.copy(alpha = 0.9f),
                        )
                    )
                ),
            ) {
                if (r.videoUrl.isNotBlank()) {
                    val active = pager.currentPage == i
                    PhotoBox(r.coverUrl, Modifier.fillMaxSize(), r.emoji)
                    AndroidView(
                        factory = { context ->
                            VideoView(context).apply {
                                setVideoURI(Uri.parse(r.videoUrl))
                                setOnPreparedListener { player ->
                                    videoReady = true
                                    player.isLooping = true
                                    if (active) start()
                                }
                                setOnErrorListener { _, _, _ -> videoFailed = true; true }
                            }
                        },
                        update = { player ->
                            if (active && !player.isPlaying) player.start()
                            else if (!active && player.isPlaying) player.pause()
                        },
                        onRelease = { player -> player.stopPlayback() },
                        modifier = Modifier.fillMaxSize(),
                    )
                    if (!videoReady || videoFailed) {
                        Box(Modifier.align(Alignment.Center), contentAlignment = Alignment.Center) {
                            if (videoFailed) Text("ویدیو در دسترس نیست", color = Color.White, style = MaterialTheme.typography.labelLarge)
                            else CircularProgressIndicator(color = Color.White)
                        }
                    }
                } else {
                    PhotoBox(r.coverUrl, Modifier.fillMaxSize(), r.emoji)
                    Icon(Icons.Filled.PlayArrow, null, Modifier.align(Alignment.Center).size(72.dp), tint = Color.White.copy(alpha = 0.85f))
                }
                Column(Modifier.align(Alignment.BottomStart).padding(Spacing.lg)) {
                    Text(r.caption, color = Color.White, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Text("▶ ${r.views}", color = Color.White.copy(alpha = 0.85f))
                }
                Column(
                    Modifier.align(Alignment.BottomEnd).padding(Spacing.lg),
                    verticalArrangement = Arrangement.spacedBy(Spacing.lg),
                ) {
                    listOf(Icons.Filled.Favorite to "1.2k", Icons.Filled.ChatBubbleOutline to "310", Icons.Filled.Share to s.share).forEach { (icon, label) ->
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Icon(icon, null, tint = Color.White)
                            Text(label, color = Color.White, fontSize = 11.sp)
                        }
                    }
                }
            }
        }
        IconButton(onClick = onBack, Modifier.statusBarsPadding().padding(Spacing.sm)) {
            Icon(Icons.Filled.Close, null, tint = Color.White)
        }
    }
}

/** 10. Gallery detail — big photo + caption + like. */
@Composable
fun GalleryDetailScreen(barberId: String, imageId: String, onBack: () -> Unit) {
    val s = LocalStrings.current
    val b = MockData.barberById(barberId)
    val image = b.gallery.firstOrNull { it.id == imageId } ?: b.gallery.firstOrNull()
    var liked by remember(imageId) { mutableStateOf(false) }

    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            Text(b.name, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
        }
        FullscreenPhoto(
            url = image?.photoUrl.orEmpty(),
            description = image?.caption ?: b.name,
            modifier = Modifier.fillMaxWidth().weight(1f),
        )
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            Icon(
                if (liked) Icons.Filled.Favorite else Icons.Filled.FavoriteBorder, null,
                tint = if (liked) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface,
                modifier = Modifier.clip(CircleShape).clickable { liked = !liked }.padding(4.dp),
            )
            Spacer(Modifier.width(Spacing.md))
            Icon(Icons.Filled.ChatBubbleOutline, null)
            Spacer(Modifier.width(Spacing.md))
            Icon(Icons.Filled.Share, null)
            Spacer(Modifier.weight(1f))
            Icon(Icons.Filled.Bookmark, null)
        }
        Text(
            image?.caption ?: "",
            Modifier.padding(horizontal = Spacing.md),
            style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Bold,
        )
        Text(
            "${(image?.likes ?: 0) + if (liked) 1 else 0} ♥",
            Modifier.padding(Spacing.md),
            style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}
