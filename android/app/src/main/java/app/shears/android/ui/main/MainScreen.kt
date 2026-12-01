package app.shears.android.ui.main

import androidx.compose.animation.*
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import app.shears.android.data.Role
import app.shears.android.ui.AppViewModel
import app.shears.android.ui.designsystem.*
import app.shears.android.ui.discover.DiscoverScreen
import app.shears.android.ui.explore.BarberListScreen
import app.shears.android.ui.home.BookingsScreen
import app.shears.android.ui.home.ProfileScreen
import app.shears.android.ui.map.BarberMapScreen

/**
 * Role-based tab host. Detail pages are real navigation routes —
 * [nav] receives route strings ("barber/b1", "wallet", …).
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainScreen(vm: AppViewModel, nav: (String) -> Unit) {
    val s = LocalStrings.current
    val themeState = LocalThemeState.current

    val tabs = when (vm.role) {
        Role.CLIENT -> listOf(
            TabSpec(Icons.Filled.Map, s.explore),
            TabSpec(Icons.Filled.Collections, s.discover),
            TabSpec(Icons.Filled.DateRange, s.bookings),
            TabSpec(Icons.Filled.Person, s.profile),
        )
        Role.BARBER -> listOf(
            TabSpec(Icons.Filled.Dashboard, s.dashboard),
            TabSpec(Icons.Filled.Collections, s.discover),
            TabSpec(Icons.Filled.DateRange, s.bookings),
            TabSpec(Icons.Filled.Person, s.profile),
        )
        Role.ADMIN -> listOf(
            TabSpec(Icons.Filled.Dashboard, s.dashboard),
            TabSpec(Icons.Filled.Explore, "آرایشگرها"),
            TabSpec(Icons.Filled.ManageAccounts, s.manage),
            TabSpec(Icons.Filled.Person, s.profile),
        )
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Row {
                        Text(s.appName, fontWeight = FontWeight.Black)
                        Text(" ✂", color = MaterialTheme.colorScheme.secondary)
                    }
                },
                actions = {
                    IconButton(onClick = { nav("search") }) { Icon(Icons.Filled.Search, s.searchHint) }
                    IconButton(onClick = { nav("notifications") }) { Icon(Icons.Filled.Notifications, "notifications") }
                    IconButton(onClick = { themeState.toggleMode() }) {
                        Icon(if (themeState.isDark) Icons.Filled.LightMode else Icons.Filled.DarkMode, s.theme)
                    }
                    IconButton(onClick = { themeState.toggleLang() }) { Icon(Icons.Filled.Language, s.language) }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface),
            )
        },
        bottomBar = {
            NavigationBar {
                tabs.forEachIndexed { i, tab ->
                    NavigationBarItem(
                        selected = vm.selectedTab == i,
                        onClick = { vm.selectedTab = i },
                        icon = { Icon(tab.icon, tab.label) },
                        label = { Text(tab.label, fontWeight = if (vm.selectedTab == i) FontWeight.Bold else FontWeight.Normal) },
                        alwaysShowLabel = true,
                    )
                }
            }
        },
    ) { padding ->
        Box(Modifier.padding(padding)) {
            AnimatedContent(targetState = vm.selectedTab, label = "tab") { tab ->
                when (tab) {
                    0 -> when (vm.role) {
                        Role.CLIENT -> BarberMapScreen(
                            barbers = vm.barberRows, loading = vm.barberLoading, error = vm.barberError,
                            onRefresh = vm::refreshBarbers,
                            onBarberClick = { nav("barber/${it.id}") },
                        )
                        Role.BARBER -> app.shears.android.ui.manage.BarberDashboardScreen(
                            bookings = vm.bookingsForRole(), loading = vm.bookingLoading, error = vm.bookingError,
                            onRefresh = vm::refreshBookings, onBack = {},
                        )
                        Role.ADMIN -> app.shears.android.ui.manage.AdminDashboardScreen(
                            bookings = vm.bookingsForRole(), barbers = vm.barberRows, loading = vm.bookingLoading || vm.barberLoading,
                            error = vm.bookingError ?: vm.barberError, onRefresh = { vm.refreshBookings(); vm.refreshBarbers() }, onBack = {},
                        )
                    }
                    1 -> if (vm.role == Role.ADMIN) {
                        BarberListScreen(
                            barbers = vm.barberRows, loading = vm.barberLoading, error = vm.barberError,
                            onRefresh = vm::refreshBarbers,
                            onBarberClick = { nav("barber/${it.id}") }, onBack = {},
                        )
                    } else {
                        DiscoverScreen(
                            onBarberClick = { nav("barber/${it.id}") },
                            onStoryClick = { nav("stories/${it.id}") },
                            onGalleryClick = { barber, imageId -> nav("gallery/${barber.id}/$imageId") },
                            onReelsClick = { nav("reels") },
                            appLoading = vm.loading,
                            barbers = vm.barberRows,
                        )
                    }
                    2 -> if (vm.role == Role.ADMIN) app.shears.android.ui.manage.AdminManageScreen(onBack = {})
                    else BookingsScreen(vm.bookingsForRole(), onBookingClick = { nav("booking/$it") }, onCancel = vm::cancelBooking, onRefresh = vm::refreshBookings, error = vm.bookingError, loading = vm.bookingLoading)
                    else -> ProfileScreen(
                        when (vm.role) { Role.CLIENT -> s.roleClient; Role.BARBER -> s.roleBarber; Role.ADMIN -> s.roleAdmin },
                        onNavigate = nav,
                    )
                }
            }
        }
    }
}

private data class TabSpec(val icon: ImageVector, val label: String)
