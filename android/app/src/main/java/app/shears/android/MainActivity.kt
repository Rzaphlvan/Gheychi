package app.shears.android

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import app.shears.android.ui.AppViewModel
import app.shears.android.data.PlatformApi
import app.shears.android.ui.manage.PlatformManagementScreen
import app.shears.android.ui.barber.BarberProfileScreen
import app.shears.android.ui.booking.BookingDetailScreen
import app.shears.android.ui.booking.CheckoutScreen
import app.shears.android.ui.booking.ReservationScreen
import app.shears.android.ui.designsystem.*
import app.shears.android.ui.entry.AuthScreen
import app.shears.android.ui.entry.OnboardingScreen
import app.shears.android.ui.entry.SplashScreen
import app.shears.android.ui.explore.BarberListScreen
import app.shears.android.ui.explore.SearchScreen
import app.shears.android.ui.login.LoginScreen
import app.shears.android.ui.home.BookingsScreen
import app.shears.android.ui.main.MainScreen
import app.shears.android.ui.manage.*
import app.shears.android.ui.misc.*
import app.shears.android.ui.more.*
import app.shears.android.ui.social.*
import org.maplibre.android.MapLibre

/**
 * SHEARS — single-activity architecture.
 * All 23 screens live in one Navigation-Compose graph (the modern
 * Android "best framework": Compose + Navigation + Material3 + MVVM).
 */
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        MapLibre.getInstance(this) // before any MapView (map.sahab.site styles)
        val sessionPrefs = getSharedPreferences("gheychi_session", MODE_PRIVATE)
        PlatformApi.restoreSession(sessionPrefs.getString("token", null))
        val savedSalonId = sessionPrefs.getString("salonId", null)
        val savedBranchId = sessionPrefs.getString("branchId", null)
        val savedRole = sessionPrefs.getString("role", "CLIENT") ?: "CLIENT"
        var initialRole = runCatching { app.shears.android.data.Role.valueOf(savedRole) }.getOrDefault(app.shears.android.data.Role.CLIENT)
        var sessionChecked by mutableStateOf(false)

        setContent {
            val themeState = remember { ShearsThemeState() }
            CompositionLocalProvider(LocalThemeState provides themeState) {
                ShearsTheme {
                    val vm: AppViewModel = viewModel()
                    val nav = rememberNavController()
                    val back: () -> Unit = { nav.popBackStack() }
                    val go: (String) -> Unit = { route -> nav.navigate(route) }
                    LaunchedEffect(Unit) {
                        if (PlatformApi.currentToken() != null) {
                            try {
                                savedSalonId?.let { PlatformApi.salonId = it }
                                savedBranchId?.let { PlatformApi.branchId = it }
                                val user = PlatformApi.me().optJSONObject("user")
                                sessionPrefs.edit().putString("organizationId", PlatformApi.organizationId).putString("salonId", PlatformApi.salonId).putString("branchId", PlatformApi.branchId).apply()
                                initialRole = when (user?.optString("role")) { "BARBER" -> app.shears.android.data.Role.BARBER; "SUPER_ADMIN", "ORG_OWNER", "SALON_MANAGER", "RECEPTIONIST", "ACCOUNTANT" -> app.shears.android.data.Role.ADMIN; else -> app.shears.android.data.Role.CLIENT }
                                sessionPrefs.edit().putString("role", initialRole.name).apply()
                            } catch (_: Exception) {
                                PlatformApi.restoreSession(null)
                                PlatformApi.selectBranch("", "salon_demo")
                                sessionPrefs.edit().clear().apply()
                            }
                        }
                        sessionChecked = true
                    }

                    Surface(Modifier.fillMaxSize()) {
                        if (!sessionChecked) androidx.compose.foundation.layout.Box(Modifier.fillMaxSize(), contentAlignment = androidx.compose.ui.Alignment.Center) { androidx.compose.material3.CircularProgressIndicator() }
                        else NavHost(navController = nav, startDestination = "splash") {

                            // ── entry flow ────────────────────────────
                            composable("splash") {
                                SplashScreen(onDone = {
                                    if (PlatformApi.currentToken() != null) {
                                        vm.login(initialRole)
                                        nav.navigate("main") { popUpTo("splash") { inclusive = true } }
                                    } else nav.navigate("onboarding") { popUpTo("splash") { inclusive = true } }
                                })
                            }
                            composable("onboarding") {
                                OnboardingScreen(onDone = {
                                    nav.navigate("login") { popUpTo("onboarding") { inclusive = true } }
                                })
                            }
                            composable("login") {
                                LoginScreen(onLogin = { role ->
                                    sessionPrefs.edit().putString("role", role.name).putString("token", PlatformApi.currentToken()).putString("organizationId", PlatformApi.organizationId).putString("salonId", PlatformApi.salonId).putString("branchId", PlatformApi.branchId).apply()
                                    vm.login(role)
                                    nav.navigate("main") { popUpTo("login") { inclusive = true } }
                                })
                            }
                            composable("register") {
                                LoginScreen(onLogin = {
                                    sessionPrefs.edit().putString("role", it.name).putString("token", PlatformApi.currentToken()).putString("organizationId", PlatformApi.organizationId).putString("salonId", PlatformApi.salonId).putString("branchId", PlatformApi.branchId).apply()
                                    vm.login(it)
                                    nav.navigate("main") { popUpTo("register") { inclusive = true } }
                                })
                            }

                            // ── main tab host ─────────────────────────
                            composable("main") { MainScreen(vm, nav = go) }
                            composable("bookings") {
                                BookingsScreen(
                                    bookings = vm.bookingsForRole(),
                                    onBookingClick = { go("booking/$it") },
                                    onCancel = vm::cancelBooking,
                                    onRefresh = vm::refreshBookings,
                                    error = vm.bookingError,
                                    loading = vm.bookingLoading,
                                )
                            }

                            // ── explore / social ──────────────────────
                            composable("barberList") {
                                BarberListScreen(
                                    barbers = vm.barberRows, loading = vm.barberLoading, error = vm.barberError,
                                    onRefresh = vm::refreshBarbers,
                                    onBarberClick = { go("barber/${it.id}") }, onBack = back,
                                )
                            }
                            composable("search") {
                                SearchScreen(
                                    barbers = vm.barberRows, loading = vm.barberLoading, error = vm.barberError,
                                    onRefresh = vm::refreshBarbers,
                                    onBarberClick = { go("barber/${it.id}") }, onBack = back,
                                )
                            }
                            composable(
                                "barber/{id}",
                                arguments = listOf(navArgument("id") { type = NavType.StringType }),
                            ) { entry ->
                                val id = entry.arguments?.getString("id") ?: "b1"
                                BarberProfileScreen(
                                    barberId = id,
                                    isFollowing = id in vm.following.value,
                                    onFollow = { vm.toggleFollow(id) },
                                    onBook = { go("reservation/$id") },
                                    onOpenStory = { go("stories/$id") },
                                    onOpenGallery = { imageId -> go("gallery/$id/$imageId") },
                                    onOpenReels = { go("reels") },
                                    onBack = back,
                                )
                            }
                            composable(
                                "stories/{id}",
                                arguments = listOf(navArgument("id") { type = NavType.StringType }),
                            ) { entry ->
                                StoriesViewerScreen(barberId = entry.arguments?.getString("id") ?: "b1", onDone = back)
                            }
                            composable("reels") { ReelsScreen(onBack = back) }
                            composable(
                                "gallery/{id}/{imageId}",
                                arguments = listOf(
                                    navArgument("id") { type = NavType.StringType },
                                    navArgument("imageId") { type = NavType.StringType },
                                ),
                            ) { entry ->
                                GalleryDetailScreen(
                                    barberId = entry.arguments?.getString("id") ?: "b1",
                                    imageId = entry.arguments?.getString("imageId") ?: "g1",
                                    onBack = back,
                                )
                            }

                            // ── booking flow ──────────────────────────
                            composable(
                                "reservation/{id}",
                                arguments = listOf(navArgument("id") { type = NavType.StringType }),
                            ) { entry ->
                                ReservationScreen(
                                    barberId = entry.arguments?.getString("id") ?: "b1",
                                    onDone = { bookingId ->
                                        if (bookingId == null) nav.popBackStack()
                                        else nav.navigate("booking/$bookingId") { popUpTo("main") }
                                    },
                                )
                            }
                            composable("checkout") {
                                CheckoutScreen(onPaid = { go("booking/bk1") }, onBack = back)
                            }
                            composable(
                                "booking/{id}",
                                arguments = listOf(navArgument("id") { type = NavType.StringType }),
                            ) { entry ->
                                BookingDetailScreen(bookingId = entry.arguments?.getString("id") ?: "bk1", onBack = back)
                            }

                            // ── account & settings ────────────────────
                            composable("wallet") { WalletScreen(onBack = back) }
                            composable("notifications") { NotificationsScreen(onBack = back) }
                            composable("discounts") { DiscountsScreen(onBack = back) }
                            composable("settings") { SettingsScreen(onBack = back) }

                            // ── role dashboards ───────────────────────
                            composable("barberDash") { BarberDashboardScreen(bookings = vm.bookingsForRole(), loading = vm.bookingLoading, error = vm.bookingError, onRefresh = vm::refreshBookings, onBack = back) }
                            composable("schedule") { BarberScheduleScreen(onBack = back) }
                            composable("adminDash") { AdminDashboardScreen(bookings = vm.bookingsForRole(), barbers = vm.barberRows, loading = vm.bookingLoading || vm.barberLoading, error = vm.bookingError ?: vm.barberError, onRefresh = { vm.refreshBookings(); vm.refreshBarbers() }, onBack = back) }
                            composable("adminManage") { AdminManageScreen(onBack = back) }
                            composable("adminReports") { AdminReportsScreen(onBack = back) }

                            // ── activity pack 24–50 ────────────────
                            composable("favorites") { FavoritesScreen(onBack = back, onBarber = { go("barber/$it") }) }
                            composable("reviews") { ReviewsScreen(onBack = back, onWrite = { go("reviewWrite") }) }
                            composable("reviewWrite") { ReviewWriteScreen(onBack = back) }
                            composable("addresses") { AddressesScreen(onBack = back) }
                            composable("invite") { InviteFriendsScreen(onBack = back) }
                            composable("help") { HelpFaqScreen(onBack = back) }
                            composable("terms") { TermsScreen(onBack = back) }
                            composable("chat") { ChatSupportScreen(onBack = back) }
                            composable("notifSettings") { NotificationSettingsScreen(onBack = back) }
                            composable("earnings") { BarberEarningsScreen(onBack = back) }
                            composable("clients") { BarberClientsScreen(onBack = back, onClient = { go("reviews") }) }
                            composable("barberServices") { BarberServicesScreen(onBack = back) }
                            composable("adminFinance") { AdminFinanceScreen(onBack = back) }
                            composable("adminCoupons") { AdminCouponsScreen(onBack = back) }
                            composable("adminAudit") { AdminAuditScreen(onBack = back) }
                            composable("platformManage") { PlatformManagementScreen(onBack = back) }
                            composable("roleSelect") { RoleSelectScreen(onPick = { nav.navigate("main") }) }
                            composable("salonGallery") { SalonGalleryScreen(onBack = back) }
                            composable("photoView") { PhotoViewerScreen(onBack = back) }
                            composable("serviceDetail") { ServiceDetailScreen(onBack = back, onBook = { go("reservation/b1") }) }
                            composable("beforeAfter") { BeforeAfterScreen(onBack = back) }
                            composable("loyalty") { LoyaltyScreen(onBack = back) }
                            composable("reminders") { ReminderScreen(onBack = back) }
                            composable("staffSchedule") { StaffScheduleScreen(onBack = back) }
                            composable("branches") {
                                BranchSelectScreen(onBack = back, onBranchSelected = { branchId, salonId ->
                                    PlatformApi.selectBranch(branchId, salonId)
                                    sessionPrefs.edit().putString("branchId", branchId).putString("salonId", salonId).putString("organizationId", PlatformApi.organizationId).apply()
                                    vm.refreshBookings()
                                    vm.refreshBarbers()
                                    nav.popBackStack()
                                })
                            }
                            composable("shop") { ProductShopScreen(onBack = back, onProduct = { go("product") }) }
                            composable("product") { ProductDetailScreen(onBack = back) }
                            composable("feedback") { FeedbackScreen(onBack = back) }
                        }
                    }
                }
            }
        }
    }
}
