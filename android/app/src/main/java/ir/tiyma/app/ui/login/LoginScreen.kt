package ir.tiyma.app.ui.login

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ir.tiyma.app.BuildConfig
import ir.tiyma.app.data.PlatformApi
import ir.tiyma.app.data.Role
import kotlinx.coroutines.launch
import ir.tiyma.app.ui.designsystem.*
import ir.tiyma.app.ui.theme.*

@Composable
fun LoginScreen(onLogin: (Role) -> Unit) {
    val s = LocalStrings.current
    val themeState = LocalThemeState.current
    var identifier by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var selectedDemo by remember { mutableStateOf<String?>(null) }
    val coroutine = rememberCoroutineScope()
    val context = androidx.compose.ui.platform.LocalContext.current

    // entrance choreography
    var entered by remember { mutableStateOf(false) }
    val transition = updateTransition(targetState = entered, label = "login")
    val visible by transition.animateFloat(
        transitionSpec = { tween(700, easing = Motion.decelerate) }, label = "vis"
    ) { if (it) 1f else 0f }
    LaunchedEffect(Unit) { entered = true }

    // breathing logo
    val breathe = rememberInfiniteTransition(label = "breathe")
    val logoScale by breathe.animateFloat(
        initialValue = 1f, targetValue = 1.04f,
        animationSpec = infiniteRepeatable(tween(2600, easing = Motion.standard), RepeatMode.Reverse),
        label = "logoScale",
    )

    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        // soft ambient brand glow at the top
        Box(
            Modifier.fillMaxWidth().height(340.dp).background(
                Brush.verticalGradient(
                    listOf(
                        MaterialTheme.colorScheme.primary.copy(alpha = 0.12f),
                        MaterialTheme.colorScheme.secondary.copy(alpha = 0.05f),
                        Color.Transparent,
                    )
                )
            )
        )

        // top toggles
        Row(
            Modifier.fillMaxWidth().padding(Spacing.md).statusBarsPadding(),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            PillToggle(
                text = if (themeState.lang == AppLang.FA) "EN" else "فارسی",
                onClick = { themeState.toggleLang() },
            )
            PillToggle(
                text = when (themeState.mode) {
                    AppMode.SYSTEM -> s.system; AppMode.LIGHT -> s.light; AppMode.DARK -> s.dark
                },
                onClick = { themeState.toggleMode() },
            )
        }

        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState())
                .padding(horizontal = Spacing.xl),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Spacer(Modifier.height(40.dp))

            // animated logo mark
            TiymaLogo(
                Modifier.size(92.dp).scale(logoScale * visible),
                contentDescription = s.appName,
            )
            Spacer(Modifier.height(Spacing.lg))
            Text(
                s.loginTitle,
                style = MaterialTheme.typography.headlineMedium,
                color = MaterialTheme.colorScheme.onBackground, fontWeight = FontWeight.Black,
                textAlign = TextAlign.Center,
                modifier = Modifier.alpha(visible),
            )
            Spacer(Modifier.height(Spacing.sm))
            Text(
                s.tagline,
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.alpha(visible),
            )

            Spacer(Modifier.height(Spacing.xl))

            Text("با شماره، ایمیل یا نام کاربری وارد شوید.", color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.labelLarge, modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(Spacing.sm))

            // card with fields
            Surface(
                shape = RoundedCornerShape(Radius.lg),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.6f)),
                shadowElevation = 8.dp,
                modifier = Modifier.fillMaxWidth().animateContentSize(),
            ) {
                Column(Modifier.padding(Spacing.lg), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
                    OutlinedTextField(
                        value = identifier, onValueChange = { identifier = it; selectedDemo = null },
                        label = { Text("شماره، ایمیل یا نام کاربری") }, singleLine = true,
                        leadingIcon = { Icon(Icons.Filled.Person, null, tint = MaterialTheme.colorScheme.onSurfaceVariant) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(16.dp),
                    )
                    OutlinedTextField(
                        value = password, onValueChange = { password = it; selectedDemo = null },
                        label = { Text(s.password) }, singleLine = true,
                        leadingIcon = { Icon(Icons.Filled.Lock, null, tint = MaterialTheme.colorScheme.onSurfaceVariant) },
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(16.dp),
                    )
                    if (BuildConfig.DEBUG) {
                        Text("ورود آزمایشی", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                            RoleChip("مدیر", selectedDemo == "admin", Modifier.weight(1f)) {
                                identifier = "admin"
                                password = "admin"
                                selectedDemo = "admin"
                                error = null
                            }
                            RoleChip("مشتری", selectedDemo == "user", Modifier.weight(1f)) {
                                identifier = "user"
                                password = "user"
                                selectedDemo = "user"
                                error = null
                            }
                            RoleChip("آرایشگر", selectedDemo == "barber", Modifier.weight(1f)) {
                                identifier = "barber"
                                password = "barber"
                                selectedDemo = "barber"
                                error = null
                            }
                        }
                    }
                    if (error != null) Text(error.orEmpty(), color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                    Button(
                        onClick = {
                            error = null; busy = true
                            coroutine.launch {
                                try {
                                    PlatformApi.login(identifier.trim(), password)
                                    val authenticatedRole = when (PlatformApi.lastUser?.optString("role")) {
                                        "BARBER" -> Role.BARBER
                                        "SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "RECEPTIONIST", "ACCOUNTANT" -> Role.ADMIN
                                        else -> Role.CLIENT
                                    }
                                    context.getSharedPreferences("tiyma_session", android.content.Context.MODE_PRIVATE).edit()
                                        .putString("token", PlatformApi.currentToken())
                                        .putString("role", authenticatedRole.name)
                                        .apply()
                                    onLogin(authenticatedRole)
                                } catch (e: Exception) { error = e.message ?: "ورود انجام نشد." }
                                finally { busy = false }
                            }
                        },
                        enabled = !busy && identifier.isNotBlank() && password.isNotBlank(),
                        modifier = Modifier.fillMaxWidth().height(54.dp),
                        shape = RoundedCornerShape(18.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary),
                    ) {
                        Text(if (busy) "در حال ورود…" else s.continueBtn, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.width(Spacing.sm))
                        Icon(Icons.Filled.ArrowBack, null) // RTL-aware direction
                    }
                }
            }

            Spacer(Modifier.height(Spacing.md))
            Text(
                "تایما · مدیریت آرایشگاه مردانه",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(Spacing.xl))
        }
    }
}

@Composable
private fun PillToggle(text: String, onClick: () -> Unit) {
    Surface(
        shape = RoundedCornerShape(Radius.pill),
        color = MaterialTheme.colorScheme.surfaceVariant,
        modifier = Modifier.clip(RoundedCornerShape(Radius.pill)).clickable(
            interactionSource = remember { MutableInteractionSource() }, indication = null, onClick = onClick,
        ),
    ) {
        Text(
            text, color = MaterialTheme.colorScheme.onSurfaceVariant,
            style = MaterialTheme.typography.labelLarge,
            modifier = Modifier.padding(horizontal = Spacing.md, vertical = Spacing.sm),
        )
    }
}

@Composable
private fun RoleChip(label: String, selected: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val bg by animateColorAsState(
        if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant,
        label = "chipBg",
    )
    val fg by animateColorAsState(
        if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
        label = "chipFg",
    )
    Surface(
        shape = RoundedCornerShape(Radius.pill), color = bg,
        modifier = modifier.clip(RoundedCornerShape(Radius.pill)).clickable(
            interactionSource = remember { MutableInteractionSource() }, indication = null, onClick = onClick,
        ),
    ) {
        Text(
            label, color = fg, fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
            textAlign = TextAlign.Center,
            style = MaterialTheme.typography.labelLarge,
            modifier = Modifier.fillMaxWidth().padding(vertical = Spacing.md),
        )
    }
}
