package ir.tiyma.app.ui.designsystem

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.Image
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ir.tiyma.app.ui.theme.*

// ─────────────────────────────────────────────────────────────
//  TIYMA DESIGN SYSTEM — tokens, theming, bilingual strings
// ─────────────────────────────────────────────────────────────

// ── Spacing scale ─────────────────────────────────────────────
object Spacing { val xs=4.dp; val sm=8.dp; val md=16.dp; val lg=24.dp; val xl=32.dp; val xxl=48.dp }

// ── Radius scale ──────────────────────────────────────────────
object Radius { val sm=12.dp; val md=18.dp; val lg=28.dp; val pill=999.dp }

@Composable
fun TiymaLogo(modifier: Modifier = Modifier, contentDescription: String? = null) {
    Image(
        painter = painterResource(id = ir.tiyma.app.R.drawable.tiyma_logo),
        contentDescription = contentDescription,
        contentScale = ContentScale.Fit,
        modifier = modifier,
    )
}

// ── Motion tokens ─────────────────────────────────────────────
object Motion {
    val fast = 150; val base = 250; val slow = 400
    val standard = CubicBezierEasing(0.32f, 0.72f, 0f, 1f)
    val decelerate = CubicBezierEasing(0f, 0f, 0.2f, 1f)
    val spring = CubicBezierEasing(0.34f, 1.56f, 0.64f, 1f)
    fun <T> enterSpec() = tween<T>(slow, easing = decelerate)
}

// ── Shape scale (Apple-like rounded surfaces) ─────────────────
val AppShapes = Shapes(
    extraSmall = RoundedCornerShape(12.dp),
    small = RoundedCornerShape(16.dp),
    medium = RoundedCornerShape(20.dp),
    large = RoundedCornerShape(28.dp),
    extraLarge = RoundedCornerShape(34.dp),
)

// ── Type scale (Apple-ish hierarchy, Persian-friendly leading) ─
private val AppTypography = Typography(
    displayLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 54.sp, lineHeight = 62.sp, letterSpacing = (-0.5).sp),
    displayMedium = TextStyle(fontWeight = FontWeight.Bold, fontSize = 45.sp, lineHeight = 54.sp, letterSpacing = (-0.4).sp),
    displaySmall = TextStyle(fontWeight = FontWeight.Bold, fontSize = 37.sp, lineHeight = 46.sp, letterSpacing = (-0.3).sp),
    headlineLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 32.sp, lineHeight = 41.sp, letterSpacing = (-0.3).sp),
    headlineMedium = TextStyle(fontWeight = FontWeight.Bold, fontSize = 28.sp, lineHeight = 37.sp, letterSpacing = (-0.2).sp),
    headlineSmall = TextStyle(fontWeight = FontWeight.Bold, fontSize = 24.sp, lineHeight = 33.sp, letterSpacing = (-0.1).sp),
    titleLarge = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 20.sp, lineHeight = 29.sp),
    titleMedium = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 17.sp, lineHeight = 25.sp),
    titleSmall = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 15.sp, lineHeight = 22.sp),
    bodyLarge = TextStyle(fontWeight = FontWeight.Normal, fontSize = 16.sp, lineHeight = 27.sp),
    bodyMedium = TextStyle(fontWeight = FontWeight.Normal, fontSize = 14.sp, lineHeight = 24.sp),
    bodySmall = TextStyle(fontWeight = FontWeight.Normal, fontSize = 13.sp, lineHeight = 20.sp),
    labelLarge = TextStyle(fontWeight = FontWeight.Medium, fontSize = 14.sp, lineHeight = 20.sp),
    labelMedium = TextStyle(fontWeight = FontWeight.Medium, fontSize = 12.sp, lineHeight = 16.sp, letterSpacing = 0.2.sp),
    labelSmall = TextStyle(fontWeight = FontWeight.Medium, fontSize = 11.sp, lineHeight = 15.sp, letterSpacing = 0.2.sp),
)

// ── Theme mode / language state ───────────────────────────────
enum class AppMode { SYSTEM, LIGHT, DARK }
enum class AppLang { FA, EN }

class TiymaThemeState {
    var mode by mutableStateOf(AppMode.SYSTEM)
    var lang by mutableStateOf(AppLang.FA)
    val isDark: Boolean @Composable get() = when (mode) {
        AppMode.SYSTEM -> isSystemInDarkTheme()
        AppMode.LIGHT -> false
        AppMode.DARK -> true
    }
    fun toggleMode() { mode = when (mode) { AppMode.SYSTEM -> AppMode.DARK; AppMode.DARK -> AppMode.LIGHT; AppMode.LIGHT -> AppMode.SYSTEM } }
    fun toggleLang() { lang = if (lang == AppLang.FA) AppLang.EN else AppLang.FA }
}

val LocalThemeState = staticCompositionLocalOf { TiymaThemeState() }

// ── Bilingual strings (fa default, en) ────────────────────────
data class Strings(
    val appName: String, val tagline: String,
    val login: String, val loginTitle: String, val loginSub: String,
    val phone: String, val password: String, val continueBtn: String,
    val roleClient: String, val roleBarber: String, val roleAdmin: String, val roleLabel: String,
    val explore: String, val discover: String, val bookings: String, val profile: String,
    val today: String, val studio: String, val dashboard: String, val manage: String,
    val searchHint: String, val nearYou: String, val allBarbers: String,
    val follow: String, val following: String, val followers: String, val posts: String,
    val stories: String, val reels: String, val gallery: String, val about: String,
    val bookNow: String, val reservation: String, val chooseService: String, val chooseTime: String,
    val discountCode: String, val apply: String, val payment: String, val payOnline: String,
    val payCard: String, val payCash: String, val wallet: String, val confirm: String, val total: String,
    val myBookings: String, val upcoming: String, val past: String, val cancelled: String,
    val status: String, val price: String, val duration: String, val barber: String, val customer: String,
    val qrCode: String, val share: String, val socials: String, val discounts: String, val off: String,
    val settings: String, val language: String, val theme: String, val light: String, val dark: String, val system: String,
    val minutes: String, val toman: String, val successBooked: String, val mapStyle: String,
)

val StringsFa = Strings(
    appName = "تایما", tagline = "آرایشگاه، نوبت، برو",
    login = "ورود", loginTitle = "به تایما خوش آمدید", loginSub = "سیستم مدیریت آرایشگاه",
    phone = "شماره موبایل", password = "رمز عبور", continueBtn = "ادامه",
    roleClient = "مشتری", roleBarber = "آرایشگر", roleAdmin = "مدیر", roleLabel = "نقش شما",
    explore = "نقشه", discover = "فید", bookings = "نوبت‌ها", profile = "حساب" ,
    today = "امروز", studio = "استودیو", dashboard = "داشبورد", manage = "مدیریت",
    searchHint = "جستجوی آرایشگر یا خدمات…", nearYou = "نزدیک شما", allBarbers = "همه آرایشگرها",
    follow = "دنبال کردن", following = "دنبال‌شونده", followers = "دنبال‌کننده", posts = "پست",
    stories = "استوری", reels = "ریلز", gallery = "گالری", about = "درباره",
    bookNow = "رزرو نوبت", reservation = "رزرو نوبت", chooseService = "انتخاب خدمات", chooseTime = "انتخاب زمان",
    discountCode = "کد تخفیف", apply = "اعمال", payment = "پرداخت", payOnline = "آنلاین",
    payCard = "کارت به کارت", payCash = "نقدی", wallet = "کیف پول", confirm = "تایید", total = "مجموع",
    myBookings = "نوبت‌های من", upcoming = "آینده", past = "گذشته", cancelled = "لغو شده",
    status = "وضعیت", price = "قیمت", duration = "مدت", barber = "آرایشگر", customer = "مشتری",
    qrCode = "کیو‌آر", share = "اشتراک‌گذاری", socials = "شبکه‌های اجتماعی", discounts = "تخفیف‌ها", off = "تخفیف",
    settings = "تنظیمات", language = "زبان", theme = "پوسته", light = "روشن", dark = "تیره", system = "سیستم",
    minutes = "دقیقه", toman = "تومان", successBooked = "نوبت شما با موفقیت ثبت شد", mapStyle = "نقشه",
)

val StringsEn = Strings(
    appName = "Tiyma", tagline = "Book. Cut. Go.",
    login = "Log in", loginTitle = "Welcome to Tiyma", loginSub = "Barbershop management system",
    phone = "Phone number", password = "Password", continueBtn = "Continue",
    roleClient = "Client", roleBarber = "Barber", roleAdmin = "Admin", roleLabel = "Your role",
    explore = "Map", discover = "Feed", bookings = "Bookings", profile = "Account",
    today = "Today", studio = "Studio", dashboard = "Dashboard", manage = "Manage",
    searchHint = "Search barbers or services…", nearYou = "Near you", allBarbers = "All barbers",
    follow = "Follow", following = "Following", followers = "Followers", posts = "Posts",
    stories = "Stories", reels = "Reels", gallery = "Gallery", about = "About",
    bookNow = "Book now", reservation = "Reservation", chooseService = "Choose service", chooseTime = "Choose time",
    discountCode = "Discount code", apply = "Apply", payment = "Payment", payOnline = "Online",
    payCard = "Card transfer", payCash = "Cash", wallet = "Wallet", confirm = "Confirm", total = "Total",
    myBookings = "My bookings", upcoming = "Upcoming", past = "Past", cancelled = "Cancelled",
    status = "Status", price = "Price", duration = "Duration", barber = "Barber", customer = "Customer",
    qrCode = "QR code", share = "Share", socials = "Socials", discounts = "Discounts", off = "OFF",
    settings = "Settings", language = "Language", theme = "Theme", light = "Light", dark = "Dark", system = "System",
    minutes = "min", toman = "Toman", successBooked = "Your booking was confirmed", mapStyle = "Map",
)

val LocalStrings = staticCompositionLocalOf { StringsFa }

// ── Loading skeletons / empty states ──────────────────────────
@Composable
fun SkeletonBox(modifier: Modifier = Modifier, shape: androidx.compose.ui.graphics.Shape = RoundedCornerShape(Radius.md)) {
    val t = rememberInfiniteTransition(label = "shimmer")
    val alpha by t.animateFloat(
        initialValue = 0.35f, targetValue = 0.7f,
        animationSpec = infiniteRepeatable(tween(800, easing = Motion.standard), RepeatMode.Reverse),
        label = "alpha",
    )
    Box(modifier.clip(shape).background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = alpha)))
}

@Composable
fun SkeletonBarberRow() {
    Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f), modifier = Modifier.fillMaxWidth()) {
        Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            SkeletonBox(Modifier.size(48.dp), CircleShape)
            Spacer(Modifier.width(Spacing.md))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                SkeletonBox(Modifier.fillMaxWidth(0.5f).height(13.dp))
                SkeletonBox(Modifier.fillMaxWidth(0.75f).height(10.dp))
                SkeletonBox(Modifier.fillMaxWidth(0.35f).height(9.dp))
            }
            SkeletonBox(Modifier.size(34.dp), CircleShape)
        }
    }
}

@Composable
fun SkeletonPost(modifier: Modifier = Modifier) {
    Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f), modifier = modifier.fillMaxWidth()) {
        Column {
            Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                SkeletonBox(Modifier.size(38.dp), CircleShape)
                Spacer(Modifier.width(Spacing.sm))
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                    SkeletonBox(Modifier.fillMaxWidth(0.4f).height(12.dp))
                    SkeletonBox(Modifier.fillMaxWidth(0.25f).height(9.dp))
                }
            }
            SkeletonBox(Modifier.fillMaxWidth().height(200.dp), RoundedCornerShape(0.dp))
            Row(Modifier.padding(Spacing.md), horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
                repeat(3) { SkeletonBox(Modifier.size(22.dp), CircleShape) }
            }
        }
    }
}

@Composable
fun EmptyState(emoji: String, message: String) {
    Column(
        Modifier.fillMaxWidth().padding(Spacing.xl),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(emoji, fontSize = 52.sp)
        Spacer(Modifier.height(Spacing.md))
        Text(message, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
fun TiymaTheme(content: @Composable () -> Unit) {
    val state = LocalThemeState.current
    val dark = state.isDark
    val colors = if (dark) darkColorScheme(
        primary = md_theme_dark_primary, onPrimary = md_theme_dark_onPrimary,
        primaryContainer = md_theme_dark_primaryContainer, onPrimaryContainer = md_theme_dark_onPrimaryContainer,
        secondary = md_theme_dark_secondary, onSecondary = md_theme_dark_onSecondary,
        secondaryContainer = md_theme_dark_secondaryContainer, onSecondaryContainer = md_theme_dark_onSecondaryContainer,
        tertiary = md_theme_dark_tertiary, onTertiary = md_theme_dark_onTertiary,
        tertiaryContainer = md_theme_dark_tertiaryContainer, onTertiaryContainer = md_theme_dark_onTertiaryContainer,
        error = md_theme_dark_error, onError = md_theme_dark_onError,
        errorContainer = md_theme_dark_errorContainer, onErrorContainer = md_theme_dark_onErrorContainer,
        background = md_theme_dark_background, onBackground = md_theme_dark_onBackground,
        surface = md_theme_dark_surface, onSurface = md_theme_dark_onSurface,
        surfaceVariant = md_theme_dark_surfaceVariant, onSurfaceVariant = md_theme_dark_onSurfaceVariant,
        outline = md_theme_dark_outline, outlineVariant = md_theme_dark_outlineVariant,
        surfaceTint = md_theme_dark_surfaceTint, inverseSurface = md_theme_dark_inverseSurface,
        inverseOnSurface = md_theme_dark_inverseOnSurface, inversePrimary = md_theme_dark_inversePrimary,
        scrim = md_theme_dark_scrim,
    ) else lightColorScheme(
        primary = md_theme_light_primary, onPrimary = md_theme_light_onPrimary,
        primaryContainer = md_theme_light_primaryContainer, onPrimaryContainer = md_theme_light_onPrimaryContainer,
        secondary = md_theme_light_secondary, onSecondary = md_theme_light_onSecondary,
        secondaryContainer = md_theme_light_secondaryContainer, onSecondaryContainer = md_theme_light_onSecondaryContainer,
        tertiary = md_theme_light_tertiary, onTertiary = md_theme_light_onTertiary,
        tertiaryContainer = md_theme_light_tertiaryContainer, onTertiaryContainer = md_theme_light_onTertiaryContainer,
        error = md_theme_light_error, onError = md_theme_light_onError,
        errorContainer = md_theme_light_errorContainer, onErrorContainer = md_theme_light_onErrorContainer,
        background = md_theme_light_background, onBackground = md_theme_light_onBackground,
        surface = md_theme_light_surface, onSurface = md_theme_light_onSurface,
        surfaceVariant = md_theme_light_surfaceVariant, onSurfaceVariant = md_theme_light_onSurfaceVariant,
        outline = md_theme_light_outline, outlineVariant = md_theme_light_outlineVariant,
        surfaceTint = md_theme_light_surfaceTint, inverseSurface = md_theme_light_inverseSurface,
        inverseOnSurface = md_theme_light_inverseOnSurface, inversePrimary = md_theme_light_inversePrimary,
        scrim = md_theme_light_scrim,
    )
    val strings = if (state.lang == AppLang.FA) StringsFa else StringsEn
    val direction = if (state.lang == AppLang.FA) LayoutDirection.Rtl else LayoutDirection.Ltr
    CompositionLocalProvider(LocalStrings provides strings, LocalLayoutDirection provides direction) {
        MaterialTheme(colorScheme = colors, typography = AppTypography, shapes = AppShapes, content = content)
    }
}
