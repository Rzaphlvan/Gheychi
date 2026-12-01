package app.shears.android.ui.media

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.sp
import app.shears.android.ui.designsystem.SkeletonBox
import coil.compose.SubcomposeAsyncImage
import coil.compose.SubcomposeAsyncImageContent
import androidx.compose.material3.Text

/** Coil-backed media with visible loading and graceful fallback states. */
@Composable
fun Avatar(url: String, emoji: String = "🙂", modifier: Modifier = Modifier) {
    Box(modifier.clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer), contentAlignment = Alignment.Center) {
        if (url.isNotBlank()) {
            SubcomposeAsyncImage(
                model = url,
                contentDescription = "تصویر پروفایل",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
                loading = { Text(emoji, fontSize = 20.sp) },
                error = { Text(emoji, fontSize = 20.sp) },
                success = { SubcomposeAsyncImageContent() },
            )
        } else Text(emoji, fontSize = 20.sp)
    }
}

@Composable
fun PhotoBox(url: String, modifier: Modifier = Modifier, emoji: String = "💈") {
    Box(modifier.background(Brush.linearGradient(listOf(
        MaterialTheme.colorScheme.surfaceVariant,
        MaterialTheme.colorScheme.primaryContainer,
    ))), contentAlignment = Alignment.Center) {
        if (url.isNotBlank()) {
            SubcomposeAsyncImage(
                model = url,
                contentDescription = emoji,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
                loading = { SkeletonBox(Modifier.fillMaxSize()) },
                error = { Text(emoji, fontSize = 32.sp) },
                success = { SubcomposeAsyncImageContent() },
            )
        } else Text(emoji, fontSize = 32.sp)
    }
}

@Composable
fun FullscreenPhoto(url: String, description: String, modifier: Modifier = Modifier) {
    Box(modifier.background(androidx.compose.ui.graphics.Color.Black), contentAlignment = Alignment.Center) {
        if (url.isNotBlank()) {
            SubcomposeAsyncImage(
                model = url,
                contentDescription = description,
                contentScale = ContentScale.Fit,
                modifier = Modifier.fillMaxSize(),
                loading = { SkeletonBox(Modifier.fillMaxSize()) },
                error = { Text("تصویر بارگیری نشد", color = androidx.compose.ui.graphics.Color.White) },
                success = { SubcomposeAsyncImageContent() },
            )
        } else Text("تصویری موجود نیست", color = androidx.compose.ui.graphics.Color.White)
    }
}
