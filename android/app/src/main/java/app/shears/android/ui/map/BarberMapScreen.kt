package app.shears.android.ui.map

import android.os.Bundle
import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.ui.platform.LocalContext
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.launch
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import app.shears.android.BuildConfig
import app.shears.android.data.Barber
import app.shears.android.ui.designsystem.*
import app.shears.android.ui.media.Avatar
import org.maplibre.android.MapLibre
import org.maplibre.android.annotations.Marker
import org.maplibre.android.annotations.MarkerOptions
import org.maplibre.android.camera.CameraPosition
import org.maplibre.android.camera.CameraUpdateFactory
import org.maplibre.android.geometry.LatLng
import org.maplibre.android.maps.MapView
import org.maplibre.android.maps.Style

/** Map styles via the map.sahab.site proxy (works on any network). */
private val API_BASE_URL = BuildConfig.API_BASE_URL.trimEnd('/')
private val STYLE_LIGHT = "$API_BASE_URL/api/map/style?name=positron"
private val STYLE_DARK = "$API_BASE_URL/api/map/style?name=dark-matter"
private val TEHRAN = LatLng(35.7219, 51.3347)

/**
 * Full-screen map + scrollable bottom sheet.
 * Tapping a marker or a row FOCUSES the camera on that barber.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BarberMapScreen(
    barbers: List<Barber>,
    loading: Boolean = false,
    error: String? = null,
    onRefresh: () -> Unit = {},
    onBarberClick: (Barber) -> Unit,
) {
    val s = LocalStrings.current
    val themeState = LocalThemeState.current
    val dark = themeState.isDark
    var selectedId by remember { mutableStateOf<String?>(null) }
    var mapReady by remember { mutableStateOf(false) }
    var mapRef by remember { mutableStateOf<org.maplibre.android.maps.MapLibreMap?>(null) }

    fun focus(b: Barber) {
        selectedId = b.id
        mapRef?.animateCamera(
            CameraUpdateFactory.newLatLngZoom(LatLng(b.lat, b.lng), 15.2), 700
        )
    }

    val sheetScope = rememberCoroutineScope()
    val sheetState = rememberStandardBottomSheetState(
        initialValue = SheetValue.PartiallyExpanded,
        skipHiddenState = true,
    )
    val scaffoldState = rememberBottomSheetScaffoldState(bottomSheetState = sheetState)

    BottomSheetScaffold(
        scaffoldState = scaffoldState,
        sheetPeekHeight = 190.dp,
        sheetSwipeEnabled = true,
        sheetShape = RoundedCornerShape(topStart = Radius.lg, topEnd = Radius.lg),
        sheetShadowElevation = 16.dp,
        sheetContent = {
            Column(Modifier.fillMaxWidth().fillMaxHeight(0.78f)) {
                // Material 3 sheet handles drag anywhere in its header; LazyColumn
                // retains its own vertical scroll gesture for list contents.
                Box(
                    Modifier.fillMaxWidth().height(44.dp).clickable {
                        sheetScope.launch {
                            if (sheetState.currentValue == SheetValue.Expanded) sheetState.partialExpand()
                            else sheetState.expand()
                        }
                    },
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Box(Modifier.width(44.dp).height(4.dp).clip(RoundedCornerShape(Radius.pill)).background(MaterialTheme.colorScheme.outlineVariant))
                        Icon(if (sheetState.currentValue == SheetValue.Expanded) Icons.Filled.ExpandMore else Icons.Filled.ExpandLess, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
                Row(Modifier.fillMaxWidth().padding(horizontal = Spacing.md), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text(s.allBarbers, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Text("${barbers.size}", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                }
                Spacer(Modifier.height(Spacing.sm))
                if (loading && barbers.isEmpty()) CircularProgressIndicator(Modifier.padding(Spacing.md))
                else if (barbers.isEmpty()) Column(Modifier.fillMaxWidth().padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                    Text(error ?: "در این سالن آرایشگری از سرور دریافت نشد.", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    OutlinedButton(onClick = onRefresh) { Text("تلاش دوباره") }
                }
                else LazyColumn(
                    modifier = Modifier.weight(1f),
                    contentPadding = PaddingValues(start = Spacing.md, end = Spacing.md, bottom = Spacing.xl),
                    verticalArrangement = Arrangement.spacedBy(Spacing.sm),
                ) {
                    items(barbers, key = { it.id }) { b ->
                        BarberRow(b, selected = b.id == selectedId, onClick = { onBarberClick(b) }, onOpen = { onBarberClick(b) })
                    }
                }
            }
        },
    ) { padding ->
        Box(Modifier.fillMaxSize().padding(padding)) {
            SahabMap(
                dark = dark,
                barbers = barbers.filter { it.hasCoordinates },
                onReady = { map, markerOf ->
                    mapRef = map
                    mapReady = true
                    map.setOnMarkerClickListener { marker: Marker ->
                        markerOf[marker.id]?.let { focus(it) }
                        true
                    }
                },
            )
            if (!mapReady) SkeletonBox(Modifier.fillMaxSize(), RoundedCornerShape(0.dp))

            FilledIconButton(
                onClick = { mapRef?.animateCamera(CameraUpdateFactory.newLatLngZoom(TEHRAN, 11.5)) },
                modifier = Modifier.align(Alignment.CenterEnd).padding(Spacing.md).size(48.dp),
                colors = IconButtonDefaults.filledIconButtonColors(containerColor = MaterialTheme.colorScheme.secondary),
            ) { Icon(Icons.Filled.MyLocation, "focus", Modifier.size(22.dp)) }

            Surface(
                modifier = Modifier.align(Alignment.TopCenter).fillMaxWidth().statusBarsPadding().padding(Spacing.md),
                shape = RoundedCornerShape(Radius.lg),
                color = MaterialTheme.colorScheme.surface.copy(alpha = 0.96f),
                shadowElevation = 8.dp,
            ) {
                Row(
                    Modifier.fillMaxWidth().padding(start = Spacing.md, end = Spacing.sm, top = Spacing.sm, bottom = Spacing.sm),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("کشف آرایشگرها", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                        Text("نشانگر: موقعیت · کارت: مشاهده پروفایل", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
    }
}

/** MapLibre view bound to the map.sahab.site proxy styles. */
@Composable
private fun SahabMap(
    dark: Boolean,
    barbers: List<Barber>,
    onReady: (org.maplibre.android.maps.MapLibreMap, Map<Long, Barber>) -> Unit,
) {
    val lifecycleOwner = LocalLifecycleOwner.current
    val styleUrl = if (dark) STYLE_DARK else STYLE_LIGHT
    val mapViewRef = remember { mutableStateOf<MapView?>(null) }

    key(styleUrl, barbers.joinToString { it.id }) {
        AndroidView(
            factory = { ctx ->
                MapLibre.getInstance(ctx)
                MapView(ctx).apply {
                    onCreate(Bundle())
                    mapViewRef.value = this
                    getMapAsync { map ->
                        map.setStyle(Style.Builder().fromUri(styleUrl)) {
                            map.uiSettings.isAttributionEnabled = false
                            map.uiSettings.isLogoEnabled = false
                            val markerOf = mutableMapOf<Long, Barber>()
                            barbers.forEach { b ->
                                val m = map.addMarker(
                                    MarkerOptions().position(LatLng(b.lat, b.lng)).title(b.name).snippet(b.shop)
                                )
                                markerOf[m.id] = b
                            }
                            map.cameraPosition = CameraPosition.Builder().target(TEHRAN).zoom(11.2).build()
                            onReady(map, markerOf)
                        }
                    }
                }
            },
            update = { },
            onRelease = { view ->
                view.onPause()
                view.onStop()
                view.onDestroy()
            },
        )
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            mapViewRef.value?.let { mv ->
                when (event) {
                    Lifecycle.Event.ON_START -> mv.onStart()
                    Lifecycle.Event.ON_RESUME -> mv.onResume()
                    Lifecycle.Event.ON_PAUSE -> mv.onPause()
                    Lifecycle.Event.ON_STOP -> mv.onStop()
                    Lifecycle.Event.ON_DESTROY -> mv.onDestroy()
                    else -> {}
                }
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            // AndroidView.onRelease owns destruction. Avoid calling onDestroy twice
            // while NavHost removes the map destination for a profile/reservation.
            lifecycleOwner.lifecycle.removeObserver(observer)
            mapViewRef.value = null
        }
    }
}

@Composable
fun BarberRow(
    b: Barber,
    selected: Boolean = false,
    onClick: () -> Unit = {},
    onOpen: () -> Unit = onClick,
) {
    Surface(
        shape = RoundedCornerShape(Radius.md),
        color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
        modifier = Modifier.fillMaxWidth().clickable(onClick = onClick),
    ) {
        Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            Avatar(b.avatarUrl, b.avatarEmoji, Modifier.size(48.dp))
            Spacer(Modifier.width(Spacing.md))
            Column(Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(b.name, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                    if (b.verified) {
                        Spacer(Modifier.width(4.dp))
                        Icon(Icons.Filled.Verified, null, Modifier.size(14.dp), tint = MaterialTheme.colorScheme.secondary)
                    }
                }
                Text(b.shop, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(b.specialties.joinToString(" · "), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
            }
            Column(horizontalAlignment = Alignment.End) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Star, null, Modifier.size(14.dp), tint = MaterialTheme.colorScheme.secondary)
                    Spacer(Modifier.width(2.dp))
                    Text("${b.rating}", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.height(4.dp))
                FilledTonalButton(onClick = onOpen, contentPadding = PaddingValues(horizontal = 12.dp, vertical = 2.dp), modifier = Modifier.height(30.dp)) {
                    Text("مشاهده", style = MaterialTheme.typography.labelSmall)
                }
            }
        }
    }
}
