package app.shears.android.ui.entry

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.shears.android.ui.designsystem.*
import app.shears.android.ui.theme.Brass
import app.shears.android.ui.theme.TonicGreen
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** 1. Splash — animated brand mark. */
@Composable
fun SplashScreen(onDone: () -> Unit) {
    val s = LocalStrings.current
    val scale = remember { Animatable(0.6f) }
    val alpha = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        launch { scale.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy)) }
        launch { alpha.animateTo(1f, tween(600)) }
        delay(1400); onDone()
    }
    Box(
        Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(TonicGreen, TonicGreen.copy(alpha = 0.8f)))),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.scale(scale.value).alpha(alpha.value)) {
            Box(
                Modifier.size(120.dp).clip(CircleShape).background(Brass),
                contentAlignment = Alignment.Center,
            ) { Text("✂", fontSize = 58.sp) }
            Spacer(Modifier.height(Spacing.lg))
            Text(s.appName, color = Color.White, style = MaterialTheme.typography.displaySmall, fontWeight = FontWeight.Black)
            Text(s.tagline, color = Color.White.copy(alpha = 0.8f), style = MaterialTheme.typography.titleMedium)
        }
    }
}

/** 2. Onboarding — animated pager carousel. */
@Composable
fun OnboardingScreen(onDone: () -> Unit) {
    val s = LocalStrings.current
    val pages = listOf(
        Triple("🗺️", s.explore, s.nearYou),
        Triple("📅", s.reservation, s.chooseTime),
        Triple("🎁", s.discounts, s.off),
    )
    val pager = rememberPagerState { pages.size }
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), horizontalArrangement = Arrangement.End) {
            TextButton(onClick = onDone) { Text("→") }
        }
        HorizontalPager(state = pager, Modifier.weight(1f)) { i ->
            val (emoji, title, sub) = pages[i]
            Column(
                Modifier.fillMaxSize().padding(Spacing.xl),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                Box(
                    Modifier.size(160.dp).clip(RoundedCornerShape(Radius.lg))
                        .background(Brush.linearGradient(listOf(TonicGreen.copy(alpha = 0.2f), Brass.copy(alpha = 0.3f)))),
                    contentAlignment = Alignment.Center,
                ) { Text(emoji, fontSize = 72.sp) }
                Spacer(Modifier.height(Spacing.xl))
                Text(title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Black)
                Spacer(Modifier.height(Spacing.sm))
                Text(sub, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center)
            }
        }
        Row(
            Modifier.fillMaxWidth().padding(Spacing.lg),
            horizontalArrangement = Arrangement.Center,
        ) {
            repeat(pages.size) { i ->
                Box(
                    Modifier.padding(4.dp).size(if (pager.currentPage == i) 12.dp else 8.dp)
                        .clip(CircleShape)
                        .background(if (pager.currentPage == i) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant)
                )
            }
        }
        Button(
            onClick = onDone,
            shape = RoundedCornerShape(Radius.md),
            modifier = Modifier.fillMaxWidth().padding(Spacing.lg).height(54.dp),
        ) { Text(s.continueBtn, fontWeight = FontWeight.Bold) }
    }
}

/** 3. Auth — login / register + OTP, tabbed. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AuthScreen(onLogin: () -> Unit) {
    val s = LocalStrings.current
    var tab by remember { mutableStateOf(0) }
    Column(Modifier.fillMaxSize().statusBarsPadding().padding(Spacing.lg)) {
        Spacer(Modifier.height(Spacing.xl))
        Text(s.loginTitle, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Black)
        Text(s.loginSub, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(Spacing.xl))
        PrimaryTabRow(selectedTabIndex = tab) {
            Tab(selected = tab == 0, onClick = { tab = 0 }, text = { Text(s.login) })
            Tab(selected = tab == 1, onClick = { tab = 1 }, text = { Text("ثبت‌نام") })
        }
        Spacer(Modifier.height(Spacing.lg))
        if (tab == 0) LoginForm(onLogin) else RegisterForm(onLogin)
    }
}

@Composable
private fun LoginForm(onLogin: () -> Unit) {
    val s = LocalStrings.current
    var phone by remember { mutableStateOf("") }
    var pass by remember { mutableStateOf("") }
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        OutlinedTextField(phone, { phone = it }, label = { Text(s.phone) }, singleLine = true, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md), leadingIcon = { Icon(Icons.Filled.Phone, null) })
        OutlinedTextField(pass, { pass = it }, label = { Text(s.password) }, singleLine = true, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md), leadingIcon = { Icon(Icons.Filled.Lock, null) })
        Button(onClick = onLogin, modifier = Modifier.fillMaxWidth().height(54.dp), shape = RoundedCornerShape(Radius.md)) {
            Text(s.continueBtn, fontWeight = FontWeight.Bold)
        }
        TextButton(onClick = onLogin, modifier = Modifier.fillMaxWidth()) { Text("ورود با کد یکبار مصرف") }
    }
}

@Composable
private fun RegisterForm(onLogin: () -> Unit) {
    val s = LocalStrings.current
    var phone by remember { mutableStateOf("") }
    var otp by remember { mutableStateOf("") }
    var otpSent by remember { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        OutlinedTextField(phone, { phone = it }, label = { Text(s.phone) }, singleLine = true, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md), leadingIcon = { Icon(Icons.Filled.Phone, null) })
        AnimatedVisibility(visible = otpSent) {
            OutlinedTextField(otp, { otp = it }, label = { Text("کد تایید") }, singleLine = true, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md), leadingIcon = { Icon(Icons.Filled.Shield, null) })
        }
        Button(
            onClick = { if (!otpSent) otpSent = true else onLogin() },
            modifier = Modifier.fillMaxWidth().height(54.dp), shape = RoundedCornerShape(Radius.md),
        ) { Text(if (!otpSent) "ارسال کد تایید" else s.confirm, fontWeight = FontWeight.Bold) }
    }
}
