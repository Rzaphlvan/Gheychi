package ir.tiyma.app.ui.main

import androidx.compose.animation.*
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role as SemanticsRole
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ir.tiyma.app.data.Role
import ir.tiyma.app.ui.AppViewModel
import ir.tiyma.app.ui.designsystem.*
import ir.tiyma.app.ui.discover.DiscoverScreen
import ir.tiyma.app.ui.explore.BarberListScreen
import ir.tiyma.app.ui.home.BookingsScreen
import ir.tiyma.app.ui.home.ProfileScreen
import ir.tiyma.app.ui.map.BarberMapScreen
import ir.tiyma.app.ui.theme.TiymaViolet
import ir.tiyma.app.ui.theme.TiymaBlue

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
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            Column(Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.background)) {
                Row(
                    Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 20.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    TiymaLogo(Modifier.size(42.dp), contentDescription = null)
                    Spacer(Modifier.width(10.dp))
                    Column(Modifier.weight(1f)) {
                        Text(s.appName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
                        Text(s.tagline, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    TopAction(Icons.Filled.Search, s.searchHint) { nav("search") }
                    TopAction(Icons.Filled.Notifications, "اعلان‌ها") { nav("notifications") }
                    TopAction(if (themeState.isDark) Icons.Filled.LightMode else Icons.Filled.DarkMode, s.theme) { themeState.toggleMode() }
                    TopAction(Icons.Filled.Language, s.language) { themeState.toggleLang() }
                }
            }
        },
        bottomBar = {
            Box(
                Modifier.fillMaxWidth()
                    .background(MaterialTheme.colorScheme.background)
                    .navigationBarsPadding()
                    .padding(horizontal = 16.dp, vertical = 10.dp),
            ) {
                Surface(
                    shape = RoundedCornerShape(30.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.6f)),
                    shadowElevation = 14.dp,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceEvenly,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        tabs.forEachIndexed { i, tab ->
                            PillTab(
                                icon = tab.icon,
                                label = tab.label,
                                selected = vm.selectedTab == i,
                                modifier = Modifier.weight(1f),
                                onClick = { vm.selectedTab = i },
                            )
                        }
                    }
                }
            }
        },
    ) { padding ->
        Box(Modifier.padding(padding)) {
            AnimatedContent(
                targetState = vm.selectedTab,
                transitionSpec = {
                    (fadeIn(tween(220)) + slideInHorizontally(tween(260)) { it / 16 })
                        .togetherWith(fadeOut(tween(160)))
                },
                label = "tab",
            ) { tab ->
                when (tab) {
                    0 -> when (vm.role) {
                        Role.CLIENT -> BarberMapScreen(
                            barbers = vm.barberRows, loading = vm.barberLoading, error = vm.barberError,
                            onRefresh = vm::refreshBarbers,
                            onBarberClick = { nav("barber/${it.id}") },
                        )
                        Role.BARBER -> ir.tiyma.app.ui.manage.BarberDashboardScreen(
                            bookings = vm.bookingsForRole(), loading = vm.bookingLoading, error = vm.bookingError,
                            onRefresh = vm::refreshBookings, onStatusChange = vm::updateBookingStatus, onBack = {},
                        )
                        Role.ADMIN -> ir.tiyma.app.ui.manage.AdminDashboardScreen(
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
                    2 -> if (vm.role == Role.ADMIN) ir.tiyma.app.ui.manage.AdminManageScreen(onBack = {})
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

@Composable
private fun TopAction(icon: ImageVector, label: String, onClick: () -> Unit) {
    IconButton(onClick = onClick) {
        Icon(icon, contentDescription = label, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(21.dp))
    }
}

@Composable
private fun PillTab(
    icon: ImageVector,
    label: String,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    val scale by animateFloatAsState(if (selected) 1f else 0.94f, label = "tabScale")
    val tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(24.dp))
            .selectable(
                selected = selected,
                role = SemanticsRole.Tab,
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                onClick = onClick,
            )
            .padding(vertical = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(3.dp),
    ) {
        Box(
            Modifier.scale(scale)
                .clip(CircleShape)
                .background(if (selected) MaterialTheme.colorScheme.primary.copy(alpha = 0.12f) else androidx.compose.ui.graphics.Color.Transparent)
                .padding(horizontal = 16.dp, vertical = 5.dp),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, contentDescription = label, tint = tint, modifier = Modifier.size(21.dp))
        }
        Text(
            label,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
            color = tint,
            maxLines = 1,
        )
    }
}

private data class TabSpec(val icon: ImageVector, val label: String)
