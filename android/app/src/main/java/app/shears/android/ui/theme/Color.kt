package app.shears.android.ui.theme

// ─────────────────────────────────────────────────────────────
//  SHEARS DESIGN SYSTEM — "tonic & brass" palette
//  Shared with the web app (gheychi.app) for cross-platform identity.
//  Light: porcelain surfaces, tonic green brand, brass accent.
//  Dark:  green-black surfaces, sage cards, warm brass accent.
// ─────────────────────────────────────────────────────────────

// ── Brand core ────────────────────────────────────────────────
val TonicGreen = androidx.compose.ui.graphics.Color(0xFF22503F)
val TonicGreenLight = androidx.compose.ui.graphics.Color(0xFF2E6B52)
val Brass = androidx.compose.ui.graphics.Color(0xFFC8933F)
val BrassDark = androidx.compose.ui.graphics.Color(0xFFD9A54C)
val Porcelain = androidx.compose.ui.graphics.Color(0xFFF3F4F2)
val GreenBlack = androidx.compose.ui.graphics.Color(0xFF121A16)
val Sage = androidx.compose.ui.graphics.Color(0xFF1A2420)

// ── Semantic ──────────────────────────────────────────────────
val SuccessGreen = androidx.compose.ui.graphics.Color(0xFF2E7D5B)
val WarningAmber = androidx.compose.ui.graphics.Color(0xFFD9A54C)
val DangerRed = androidx.compose.ui.graphics.Color(0xFFBA1A1A)

// ── LIGHT ─────────────────────────────────────────────────────
val md_theme_light_primary = TonicGreen
val md_theme_light_onPrimary = androidx.compose.ui.graphics.Color(0xFFFFFFFF)
val md_theme_light_primaryContainer = androidx.compose.ui.graphics.Color(0xFFCDE5DA)
val md_theme_light_onPrimaryContainer = androidx.compose.ui.graphics.Color(0xFF0C241B)
val md_theme_light_secondary = Brass
val md_theme_light_onSecondary = androidx.compose.ui.graphics.Color(0xFF2B1D06)
val md_theme_light_secondaryContainer = androidx.compose.ui.graphics.Color(0xFFF4E2C2)
val md_theme_light_onSecondaryContainer = androidx.compose.ui.graphics.Color(0xFF3A2A0E)
val md_theme_light_tertiary = androidx.compose.ui.graphics.Color(0xFF9C5B45)
val md_theme_light_onTertiary = androidx.compose.ui.graphics.Color(0xFFFFFFFF)
val md_theme_light_tertiaryContainer = androidx.compose.ui.graphics.Color(0xFFF2DCD3)
val md_theme_light_onTertiaryContainer = androidx.compose.ui.graphics.Color(0xFF3A1710)
val md_theme_light_error = DangerRed
val md_theme_light_onError = androidx.compose.ui.graphics.Color(0xFFFFFFFF)
val md_theme_light_errorContainer = androidx.compose.ui.graphics.Color(0xFFF9DEDC)
val md_theme_light_onErrorContainer = androidx.compose.ui.graphics.Color(0xFF410E0B)
val md_theme_light_background = Porcelain
val md_theme_light_onBackground = androidx.compose.ui.graphics.Color(0xFF12211C)
val md_theme_light_surface = androidx.compose.ui.graphics.Color(0xFFFAFBF9)
val md_theme_light_onSurface = androidx.compose.ui.graphics.Color(0xFF12211C)
val md_theme_light_surfaceVariant = androidx.compose.ui.graphics.Color(0xFFE4E8E2)
val md_theme_light_onSurfaceVariant = androidx.compose.ui.graphics.Color(0xFF3F4A44)
val md_theme_light_outline = androidx.compose.ui.graphics.Color(0xFF6B7770)
val md_theme_light_outlineVariant = androidx.compose.ui.graphics.Color(0xFFC3CCC5)
val md_theme_light_surfaceTint = TonicGreen
val md_theme_light_inverseSurface = androidx.compose.ui.graphics.Color(0xFF26332D)
val md_theme_light_inverseOnSurface = androidx.compose.ui.graphics.Color(0xFFEFF1EE)
val md_theme_light_inversePrimary = androidx.compose.ui.graphics.Color(0xFF83C7AA)
val md_theme_light_scrim = androidx.compose.ui.graphics.Color(0xFF000000)

// ── DARK ──────────────────────────────────────────────────────
val md_theme_dark_primary = androidx.compose.ui.graphics.Color(0xFF83C7AA)
val md_theme_dark_onPrimary = androidx.compose.ui.graphics.Color(0xFF0B3226)
val md_theme_dark_primaryContainer = androidx.compose.ui.graphics.Color(0xFF1E4A3A)
val md_theme_dark_onPrimaryContainer = androidx.compose.ui.graphics.Color(0xFFCDE5DA)
val md_theme_dark_secondary = BrassDark
val md_theme_dark_onSecondary = androidx.compose.ui.graphics.Color(0xFF3A2A0E)
val md_theme_dark_secondaryContainer = androidx.compose.ui.graphics.Color(0xFF4A3818)
val md_theme_dark_onSecondaryContainer = androidx.compose.ui.graphics.Color(0xFFF4E2C2)
val md_theme_dark_tertiary = androidx.compose.ui.graphics.Color(0xFFE0A08A)
val md_theme_dark_onTertiary = androidx.compose.ui.graphics.Color(0xFF3A1710)
val md_theme_dark_tertiaryContainer = androidx.compose.ui.graphics.Color(0xFF5C3225)
val md_theme_dark_onTertiaryContainer = androidx.compose.ui.graphics.Color(0xFFF2DCD3)
val md_theme_dark_error = androidx.compose.ui.graphics.Color(0xFFF2B8B5)
val md_theme_dark_onError = androidx.compose.ui.graphics.Color(0xFF601410)
val md_theme_dark_errorContainer = androidx.compose.ui.graphics.Color(0xFF8C1D18)
val md_theme_dark_onErrorContainer = androidx.compose.ui.graphics.Color(0xFFF9DEDC)
val md_theme_dark_background = GreenBlack
val md_theme_dark_onBackground = androidx.compose.ui.graphics.Color(0xFFE2E8E3)
val md_theme_dark_surface = Sage
val md_theme_dark_onSurface = androidx.compose.ui.graphics.Color(0xFFE2E8E3)
val md_theme_dark_surfaceVariant = androidx.compose.ui.graphics.Color(0xFF26332D)
val md_theme_dark_onSurfaceVariant = androidx.compose.ui.graphics.Color(0xFFBFC9C2)
val md_theme_dark_outline = androidx.compose.ui.graphics.Color(0xFF8FA098)
val md_theme_dark_outlineVariant = androidx.compose.ui.graphics.Color(0xFF41504A)
val md_theme_dark_surfaceTint = androidx.compose.ui.graphics.Color(0xFF83C7AA)
val md_theme_dark_inverseSurface = androidx.compose.ui.graphics.Color(0xFFE2E8E3)
val md_theme_dark_inverseOnSurface = androidx.compose.ui.graphics.Color(0xFF26332D)
val md_theme_dark_inversePrimary = TonicGreen
val md_theme_dark_scrim = androidx.compose.ui.graphics.Color(0xFF000000)
