package ir.tiyma.app.ui.booking

import androidx.compose.animation.*
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ir.tiyma.app.data.*
import ir.tiyma.app.data.PlatformApi
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.LocalDate
import ir.tiyma.app.ui.designsystem.*
import ir.tiyma.app.ui.media.PhotoBox
import ir.tiyma.app.ui.theme.TiymaViolet
import ir.tiyma.app.ui.theme.DangerRed
import ir.tiyma.app.ui.theme.SuccessGreen
import ir.tiyma.app.ui.theme.TiymaBlue
import ir.tiyma.app.util.Jalali
import ir.tiyma.app.util.QrCode
import kotlinx.coroutines.delay

/**
 * Reservation flow v2 — 4 steps + live status:
 *  1) category + service cards (photo, properties, video preview)
 *  2) Shamsi date strip (holidays recolored) + free/busy slot grid
 *  3) summary + submit  →  PENDING (waiting for barber acceptance)
 *  4) accepted → pay → CONFIRMED with QR ticket
 */
@Composable
fun ReservationScreen(barberId: String, onDone: (String?) -> Unit) {
    val s = LocalStrings.current
    var barber by remember(barberId) { mutableStateOf<Barber?>(null) }
    var apiServices by remember { mutableStateOf<List<ServiceItem>>(emptyList()) }
    var selectedBranchName by remember { mutableStateOf("") }
    var apiSlots by remember { mutableStateOf<List<TimeSlot>>(emptyList()) }
    var loadingCatalog by remember { mutableStateOf(true) }
    var step by remember { mutableStateOf(0) }
    var category by remember { mutableStateOf("همه") }
    var service by remember { mutableStateOf<ServiceItem?>(null) }
    var date by remember { mutableStateOf(Jalali.today()) }
    var slot by remember { mutableStateOf<TimeSlot?>(null) }
    var customerName by remember { mutableStateOf("") }
    var customerPhone by remember { mutableStateOf("") }
    var bookingState by remember { mutableStateOf<BookingState?>(null) }
    var bookingId by remember { mutableStateOf("") }
    var confirmedPrice by remember { mutableIntStateOf(0) }
    var apiError by remember { mutableStateOf<String?>(null) }
    var submitting by remember { mutableStateOf(false) }
    val coroutine = rememberCoroutineScope()
    LaunchedEffect(bookingId, bookingState) {
        if (bookingId.isBlank() || bookingState != BookingState.PENDING) return@LaunchedEffect
        while (true) {
            delay(4000)
            runCatching {
                val response = PlatformApi.bookings(id = bookingId)
                val rows = response.optJSONArray("bookings")
                val status = rows?.optJSONObject(0)?.optString("status")
                when (status) {
                    "CONFIRMED" -> bookingState = BookingState.CONFIRMED
                    "CANCELED", "CANCELLED" -> bookingState = BookingState.CANCELLED
                }
            }
        }
    }
    LaunchedEffect(barberId, PlatformApi.salonId, PlatformApi.branchId) {
        loadingCatalog = true
        apiError = null
        try {
            val catalog = PlatformApi.catalog()
            val serviceArray = catalog.optJSONArray("services")
            selectedBranchName = (0 until (catalog.optJSONArray("branches")?.length() ?: 0))
                .mapNotNull { catalog.optJSONArray("branches")?.optJSONObject(it) }
                .firstOrNull { it.optString("id") == PlatformApi.branchId }?.optString("name").orEmpty()
            apiServices = (0 until (serviceArray?.length() ?: 0)).mapNotNull { index -> serviceArray?.optJSONObject(index)?.let { row -> ServiceItem(row.optString("id"), row.optString("name"), row.optString("name"), row.optInt("priceToman"), row.optInt("durationMin")) } }
            val barberRow = (0 until (catalog.optJSONArray("barbers")?.length() ?: 0))
                .mapNotNull { catalog.optJSONArray("barbers")?.optJSONObject(it) }
                .firstOrNull { it.optString("id") == barberId }
            barber = barberRow?.let { PlatformApi.barber(barberId) }
            if (barber == null) apiError = "آرایشگر انتخاب‌شده در این سالن فعال نیست. فهرست آرایشگرها را تازه‌سازی کنید."
        } catch (e: Exception) { apiError = e.message ?: "دریافت اطلاعات سالن از سرور انجام نشد." }
        finally { loadingCatalog = false }
    }

    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(enabled = bookingState == null, onClick = { if (step > 0) step-- else onDone(null) }) { Icon(Icons.Filled.ArrowForward, null) }
            Text(s.reservation, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
        }
        Row(Modifier.fillMaxWidth().padding(horizontal = Spacing.md), horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            repeat(4) { i ->
                Box(Modifier.weight(1f).height(4.dp).clip(RoundedCornerShape(Radius.pill)).background(if (i <= step) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant))
            }
        }

        when {
            loadingCatalog && barber == null -> Box(Modifier.fillMaxWidth().padding(Spacing.xl), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
            barber == null -> Column(Modifier.fillMaxWidth().padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                Text(apiError ?: "اطلاعات آرایشگر از سرور دریافت نشد.", color = MaterialTheme.colorScheme.error)
                OutlinedButton(onClick = { onDone(null) }) { Text("بازگشت به فهرست") }
            }
            bookingState == null -> AnimatedContent(targetState = step, label = "step", transitionSpec = { 
                slideInHorizontally { it / 2 } + fadeIn() togetherWith slideOutHorizontally { -it / 2 } + fadeOut()
            }) { current ->
                Column(Modifier.padding(Spacing.md).verticalScroll(rememberScrollState())) {
                    when (current) {
                        0 -> ServiceStep(barber!!, category, { category = it }, { service = it; slot = null; step = 1 }, apiServices, loadingCatalog)
                        1 -> TimeStep(barber!!.id, service, date, slot, apiSlots, { date = it; slot = null }, { slot = it; step = 2 }, onAvailability = { apiSlots = it })
                        2 -> SummaryStep(barber!!, selectedBranchName, service, date, slot, s, customerName, { customerName = it }, customerPhone, { customerPhone = it }, apiError, submitting, PlatformApi.lastUser?.optString("phone").orEmpty()) {
                            val selectedService = service ?: return@SummaryStep
                            val selectedSlot = slot ?: return@SummaryStep
                            if (!selectedSlot.available) { apiError = "این زمان دیگر آزاد نیست؛ زمان دیگری انتخاب کنید."; return@SummaryStep }
                            val gregorian = Jalali.toGregorian(date.jy, date.jm, date.jd)
                            val bookingDate = "%04d-%02d-%02d".format(gregorian[0], gregorian[1], gregorian[2])
                            val start = selectedSlot.startMin.takeIf { it >= 0 } ?: selectedSlot.time.replace('۰','0').replace('۱','1').replace('۲','2').replace('۳','3').replace('۴','4').replace('۵','5').replace('۶','6').replace('۷','7').replace('۸','8').replace('۹','9').split(":").let { it[0].toInt() * 60 + it[1].toInt() }
                            val accountPhone = PlatformApi.lastUser?.optString("phone").orEmpty()
                            val submittedName = customerName.trim()
                            if (accountPhone.isBlank()) { apiError = "برای ثبت رزرو ابتدا وارد حساب شوید."; return@SummaryStep }
                            if (accountPhone != customerPhone.trim()) { apiError = "شماره موبایل باید با حساب واردشده یکسان باشد."; return@SummaryStep }
                            apiError = null; submitting = true
                            coroutine.launch {
                                try {
                                    val result = PlatformApi.createBooking(JSONObject()
                                        .put("barberId", barber!!.id).put("serviceId", selectedService.id)
                                        .put("date", bookingDate).put("startMin", start).put("customerName", submittedName)
                                        .put("phone", accountPhone).put("source", "ONLINE"))
                                    val created = result.optJSONObject("booking") ?: JSONObject()
                                    bookingId = created.optString("id")
                                    confirmedPrice = created.optInt("price") - created.optInt("discount")
                                    bookingState = BookingState.PENDING
                                } catch (e: Exception) { apiError = e.message ?: "رزرو به سرور نرسید." }
                                finally { submitting = false }
                            }
                        }
                    }
                }
            }
            else -> StatusStep(
                barber = barber!!, service = service, date = date, slot = slot,
                state = bookingState!!,
                bookingId = bookingId,
                onDone = { onDone(bookingId) },
                enabled = !submitting,
                confirmedPrice = confirmedPrice,
                onCancel = {
                    submitting = true; apiError = null
                    coroutine.launch {
                        try { PlatformApi.updateBooking(bookingId, "CANCELED"); onDone(null) }
                        catch (e: Exception) { apiError = e.message ?: "لغو درخواست انجام نشد." }
                        finally { submitting = false }
                    }
                },
                error = apiError,
                busy = submitting,
            )
        }
    }
}

// ── Step 1: categories + service cards ───────────────────────
@Composable
private fun ServiceStep(
    barber: Barber,
    category: String,
    onCategory: (String) -> Unit,
    onPick: (ServiceItem) -> Unit,
    services: List<ServiceItem>,
    loading: Boolean,
) {
    val categories = listOf("همه", "اصلاح مو", "رنگ", "ریش", "پوست و مراقبت")
    val filteredServices = services.filter {
        category == "همه" || it.nameFa.contains(category.removePrefix("اصلاح ").take(3)) ||
            when (category) { "اصلاح مو" -> it.nameFa.contains("مو") || it.nameFa.contains("فید"); "پوست و مراقبت" -> it.nameFa.contains("پوست") || it.nameFa.contains("پاکسازی"); else -> false }
    }

    Text("نوع خدمت", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
    Spacer(Modifier.height(Spacing.sm))
    LazyRow(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        items(categories) { c ->
            FilterChip(
                selected = category == c, onClick = { onCategory(c) },
                label = { Text(c, style = MaterialTheme.typography.labelMedium) },
            )
        }
    }
    Spacer(Modifier.height(Spacing.md))

    when {
        loading -> CircularProgressIndicator(Modifier.padding(Spacing.xl))
        filteredServices.isEmpty() -> Text("خدمتی در این سالن موجود نیست.", color = MaterialTheme.colorScheme.onSurfaceVariant)
        else -> filteredServices.forEach { sv -> ServiceCard(sv) { onPick(sv) } }
    }
}

@Composable
private fun ServiceCard(sv: ServiceItem, onPick: () -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    Surface(
        shape = RoundedCornerShape(Radius.lg),
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 2.dp,
        modifier = Modifier.fillMaxWidth().padding(vertical = Spacing.sm).clickable { expanded = !expanded },
    ) {
        Column {
            Box(Modifier.fillMaxWidth().height(150.dp)) {
                PhotoBox("https://picsum.photos/seed/${sv.id}/600/400", Modifier.fillMaxSize(), emoji = "✂️")
                // video badge
                Surface(shape = RoundedCornerShape(Radius.pill), color = Color.Black.copy(alpha = 0.55f), modifier = Modifier.align(Alignment.BottomStart).padding(Spacing.sm)) {
                    Row(Modifier.padding(horizontal = Spacing.sm, vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.PlayArrow, null, Modifier.size(13.dp), tint = Color.White)
                        Spacer(Modifier.width(3.dp))
                        Text("ویدیو کوتاه", color = Color.White, style = MaterialTheme.typography.labelSmall)
                    }
                }
                Surface(shape = RoundedCornerShape(Radius.pill), color = MaterialTheme.colorScheme.secondary, modifier = Modifier.align(Alignment.TopEnd).padding(Spacing.sm)) {
                    Text("${sv.durationMin} دقیقه", Modifier.padding(horizontal = Spacing.sm, vertical = 2.dp), color = MaterialTheme.colorScheme.onSecondary, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                }
            }
            Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(sv.nameFa, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Black)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.Star, null, Modifier.size(13.dp), tint = TiymaViolet)
                        Text("۴.۹", style = MaterialTheme.typography.labelSmall)
                        Text(" · شامل شستشو و استایلینگ", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text("${"%,d".format(sv.priceToman)}", fontWeight = FontWeight.Black, color = MaterialTheme.colorScheme.primary)
                    Text("تومان", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            AnimatedVisibility(visible = expanded) {
                Column(Modifier.padding(horizontal = Spacing.md)) {
                    HorizontalDivider()
                    Spacer(Modifier.height(Spacing.sm))
                    Text("مناسب برای موهای متوسط و کوتاه. شامل مشاوره رایگان، شستشو، اصلاح با قیچی و تیغ، و استایل نهایی.", style = MaterialTheme.typography.bodySmall)
                    Spacer(Modifier.height(Spacing.sm))
                    Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                        listOf("مشاوره رایگان", "شستشو", "استایلینگ", "گارانتی ۷ روزه").forEach {
                            Surface(shape = RoundedCornerShape(Radius.sm), color = MaterialTheme.colorScheme.primaryContainer) {
                                Text(it, Modifier.padding(horizontal = Spacing.sm, vertical = 3.dp), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onPrimaryContainer)
                            }
                        }
                    }
                    Spacer(Modifier.height(Spacing.sm))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                        repeat(3) { i ->
                            PhotoBox("https://picsum.photos/seed/${sv.id}-p$i/300/300", Modifier.weight(1f).height(80.dp).clip(RoundedCornerShape(Radius.sm)), emoji = "💈")
                        }
                    }
                    Spacer(Modifier.height(Spacing.md))
                }
            }
            Button(
                onClick = onPick,
                shape = RoundedCornerShape(Radius.md),
                modifier = Modifier.fillMaxWidth().padding(Spacing.md).height(48.dp),
            ) { Text("انتخاب این خدمت", fontWeight = FontWeight.Bold) }
        }
    }
}

// ── Step 2: Shamsi date strip + slot grid ────────────────────
@Composable
private fun TimeStep(
    barberId: String,
    service: ServiceItem?,
    date: Jalali.JalaliDate,
    selected: TimeSlot?,
    apiSlots: List<TimeSlot>,
    onDate: (Jalali.JalaliDate) -> Unit,
    onSlot: (TimeSlot) -> Unit,
    onAvailability: (List<TimeSlot>) -> Unit,
) {
    val days = remember { Jalali.nextDays(14) }
    var loading by remember { mutableStateOf(true) }
    var loadError by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(date.key, date.jy, barberId, service?.id, PlatformApi.branchId) {
        loading = true; loadError = null; onAvailability(emptyList())
        try {
            val gregorian = Jalali.toGregorian(date.jy, date.jm, date.jd)
            val dateString = "%04d-%02d-%02d".format(gregorian[0], gregorian[1], gregorian[2])
            if (service == null) { loadError = "ابتدا یک خدمت انتخاب کنید."; return@LaunchedEffect }
            val result = PlatformApi.availability(dateString, barberId, service.id)
            val rows = result.optJSONArray("slots")
            val converted = (0 until (rows?.length() ?: 0)).mapNotNull { index -> rows?.optJSONObject(index)?.let { row ->
                val start = row.optInt("startMin")
                val label = "%02d:%02d".format(start / 60, start % 60).map { ch -> if (ch in '0'..'9') "۰۱۲۳۴۵۶۷۸۹"[ch - '0'] else ch }.joinToString("")
                TimeSlot(label, if (row.optBoolean("available")) SlotState.FREE else SlotState.BUSY, row.optInt("priceToman", service?.priceToman ?: 0), start)
            } }
            onAvailability(converted)
            if (converted.isEmpty()) loadError = result.optString("reason").ifBlank { "در این روز زمانی برای رزرو وجود ندارد." }
        } catch (e: Exception) { loadError = e.message ?: "زمان‌های آزاد بارگیری نشدند." }
        finally { loading = false }
    }
    val slots = apiSlots
    val best = slots.filter { it.available }.take(3)

    Text("تاریخ نوبت (شمسی)", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
    Spacer(Modifier.height(Spacing.sm))
    LazyRow(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        items(days) { d ->
            val selected = d.key == date.key
            val bg = when {
                selected -> MaterialTheme.colorScheme.primary
                d.isHoliday -> DangerRed.copy(alpha = 0.12f)
                else -> MaterialTheme.colorScheme.surfaceVariant
            }
            val fg = when {
                selected -> MaterialTheme.colorScheme.onPrimary
                d.isHoliday -> DangerRed
                else -> MaterialTheme.colorScheme.onSurfaceVariant
            }
            Surface(
                shape = RoundedCornerShape(Radius.md), color = bg,
                modifier = Modifier.clip(RoundedCornerShape(Radius.md)).clickable { onDate(d) },
            ) {
                Column(Modifier.padding(horizontal = Spacing.md, vertical = Spacing.sm), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(d.dayName, style = MaterialTheme.typography.labelSmall, color = fg)
                    Text(Jalali.fa(d.jd), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Black, color = fg)
                    Text(d.monthName, style = MaterialTheme.typography.labelSmall, color = fg)
                    if (d.isHoliday) Text(d.holidayLabel ?: "تعطیل", style = MaterialTheme.typography.labelSmall, color = if (selected) fg else DangerRed)
                }
            }
        }
    }

    Spacer(Modifier.height(Spacing.lg))
    if (loading) { CircularProgressIndicator(Modifier.fillMaxWidth().wrapContentWidth(Alignment.CenterHorizontally)) }
    loadError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
    if (date.isHoliday) {
        Surface(shape = RoundedCornerShape(Radius.md), color = DangerRed.copy(alpha = 0.1f)) {
            Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.EventBusy, null, tint = DangerRed)
                Spacer(Modifier.width(Spacing.sm))
                Text("این روز تعطیل است — سالن پذیرش ندارد", color = DangerRed, fontWeight = FontWeight.Bold)
            }
        }
    } else {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("ساعت‌های آزاد", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Row(verticalAlignment = Alignment.CenterVertically) {
                LegendDot(SuccessGreen, "آزاد"); Spacer(Modifier.width(Spacing.sm))
                LegendDot(TiymaViolet, "بهترین"); Spacer(Modifier.width(Spacing.sm))
                LegendDot(MaterialTheme.colorScheme.surfaceVariant, "پر")
            }
        }
        Spacer(Modifier.height(Spacing.sm))
        if (best.isNotEmpty()) {
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.AutoAwesome, null, Modifier.size(16.dp), tint = TiymaViolet)
                Text("پیشنهاد ما: ${best.joinToString("، ") { it.time }}", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(Spacing.sm))
        }
        LazyVerticalGrid(
            columns = GridCells.Fixed(3),
            modifier = Modifier.height(330.dp),
            horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
            verticalArrangement = Arrangement.spacedBy(Spacing.sm),
        ) {
            items(slots) { t ->
                val isSelected = selected?.time == t.time
                val bg = when {
                    isSelected -> MaterialTheme.colorScheme.primary
                    !t.available -> MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f)
                    t.state == SlotState.BEST -> MaterialTheme.colorScheme.secondaryContainer
                    else -> SuccessGreen.copy(alpha = 0.14f)
                }
                val fg = when {
                    isSelected -> MaterialTheme.colorScheme.onPrimary
                    !t.available -> MaterialTheme.colorScheme.outline
                    t.state == SlotState.BEST -> MaterialTheme.colorScheme.onSecondaryContainer
                    else -> SuccessGreen
                }
                Surface(
                    shape = RoundedCornerShape(Radius.sm), color = bg,
                    modifier = Modifier.clip(RoundedCornerShape(Radius.sm))
                        .clickable(enabled = t.available && !loading) { onSlot(t) },
                ) {
                    Column(Modifier.fillMaxWidth().padding(vertical = Spacing.md), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(t.time, fontWeight = FontWeight.Bold, color = fg)
                        Text(
                            when {
                                !t.available -> "پر"
                                t.state == SlotState.BEST -> "بهترین"
                                else -> "آزاد"
                            },
                            style = MaterialTheme.typography.labelSmall, color = fg,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun LegendDot(color: Color, label: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(9.dp).clip(CircleShape).background(color))
        Spacer(Modifier.width(3.dp))
        Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

// ── Step 3: summary + submit ─────────────────────────────────
@Composable
private fun SummaryStep(
    barber: Barber, branchName: String, service: ServiceItem?, date: Jalali.JalaliDate, slot: TimeSlot?, s: Strings,
    customerName: String, onCustomerName: (String) -> Unit, customerPhone: String, onCustomerPhone: (String) -> Unit,
    error: String?, submitting: Boolean, accountPhone: String, onSubmit: () -> Unit,
) {
    OutlinedTextField(customerName, onCustomerName, label = { Text("نام مشتری") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
    OutlinedTextField(customerPhone, onCustomerPhone, label = { Text("شماره موبایل حساب") }, modifier = Modifier.fillMaxWidth(), singleLine = true, keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(keyboardType = androidx.compose.ui.text.input.KeyboardType.Phone), supportingText = { if (accountPhone.isNotBlank()) Text("حساب واردشده: $accountPhone") })
    Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f)) {
        Column(Modifier.padding(Spacing.lg), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            Row("سالن", barber.shop)
            Row("شعبه", branchName.ifBlank { "انتخاب نشده" })
            Row("آرایشگر", barber.name)
            Row("خدمت", service?.nameFa ?: "—")
            Row("تاریخ", "${date.dayName} ${date.label} ${Jalali.fa(date.jy)}")
            Row("ساعت", slot?.time ?: "—")
            HorizontalDivider(Modifier.padding(vertical = Spacing.sm))
            Row("مبلغ قابل پرداخت", "${"%,d".format(service?.priceToman ?: 0)} ${s.toman}")
        }
    }
    Spacer(Modifier.height(Spacing.lg))
    Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.secondaryContainer) {
        Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.Info, null, tint = MaterialTheme.colorScheme.onSecondaryContainer)
            Spacer(Modifier.width(Spacing.sm))
            Text("پس از ثبت، آرایشگر درخواست شما را تایید می‌کند و سپس پرداخت فعال می‌شود.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSecondaryContainer)
        }
    }
    Spacer(Modifier.height(Spacing.lg))
    if (error != null) Text(error, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
    HoldToReserveButton(
        enabled = !submitting && service != null && slot != null && customerName.trim().length >= 2 && customerPhone.trim().length >= 10,
        submitting = submitting,
        onSubmit = onSubmit,
    )
}

@Composable
private fun HoldToReserveButton(enabled: Boolean, submitting: Boolean, onSubmit: () -> Unit) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    var progress by remember { mutableFloatStateOf(0f) }
    var activated by remember { mutableStateOf(false) }

    LaunchedEffect(pressed, submitting) {
        if (!pressed) {
            if (!submitting) { progress = 0f; activated = false }
            return@LaunchedEffect
        }
        if (!enabled || submitting || activated) return@LaunchedEffect
        val startedAt = withFrameNanos { it }
        while (pressed && progress < 1f) {
            val now = withFrameNanos { it }
            progress = ((now - startedAt) / 900_000_000f).coerceIn(0f, 1f)
        }
        if (progress >= 1f && !activated) {
            activated = true
            onSubmit()
        }
    }

    Button(
        enabled = enabled,
        onClick = {},
        interactionSource = interaction,
        shape = RoundedCornerShape(Radius.pill),
        colors = ButtonDefaults.buttonColors(containerColor = if (progress >= 0.85f) SuccessGreen else MaterialTheme.colorScheme.primary),
        modifier = Modifier.fillMaxWidth().height(56.dp),
        contentPadding = PaddingValues(horizontal = Spacing.lg, vertical = Spacing.sm),
    ) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            if (progress > 0f && !submitting) {
                Box(
                    Modifier.align(Alignment.CenterEnd).fillMaxWidth(progress).fillMaxHeight()
                        .clip(RoundedCornerShape(Radius.pill)).background(Color.White.copy(alpha = 0.18f))
                )
            }
            Text(
                when {
                    submitting -> "در حال ثبت روی سرور…"
                    progress > 0f -> "برای ثبت نگه دارید · ${Jalali.fa((progress * 100).toInt())}٪"
                    else -> "برای ثبت رزرو نگه دارید"
                },
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onPrimary,
            )
        }
    }
}

@Composable
private fun Row(label: String, value: String) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
        Text(value, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
    }
}

// ── Status: waiting → accepted → pay → confirmed ────────────
@Composable
private fun StatusStep(
    barber: Barber, service: ServiceItem?, date: Jalali.JalaliDate, slot: TimeSlot?,
    state: BookingState,
    bookingId: String,
    onDone: () -> Unit,
    onCancel: () -> Unit,
    error: String?,
    busy: Boolean,
    enabled: Boolean,
    confirmedPrice: Int,
) {
    val s = LocalStrings.current
    Column(
        Modifier.fillMaxSize().padding(Spacing.lg),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        when (state) {
            BookingState.PENDING -> {
                val dots = rememberInfiniteTransition(label = "dots")
                val anim by dots.animateFloat(0f, 3f, animationSpec = androidx.compose.animation.core.infiniteRepeatable(
                    androidx.compose.animation.core.tween(1200), androidx.compose.animation.core.RepeatMode.Restart), label = "d")
                Text("💈", fontSize = 64.sp)
                Spacer(Modifier.height(Spacing.md))
                Text(BookingState.PENDING.labelFa, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black, textAlign = TextAlign.Center)
                Spacer(Modifier.height(Spacing.sm))
                Text("${barber.name} در حال بررسی درخواست شماست" + ".".repeat((anim.toInt() % 3) + 1), color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text("شناسه رزرو: $bookingId", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(Spacing.lg))
                OutlinedButton(onClick = onCancel, colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error)) { Text("بازگشت") }
                Spacer(Modifier.height(Spacing.lg))
                LinearProgressIndicator(Modifier.fillMaxWidth(0.6f).height(6.dp).clip(RoundedCornerShape(Radius.pill)))
            }
            BookingState.AWAITING_PAYMENT -> {
                Box(Modifier.size(84.dp).clip(CircleShape).background(SuccessGreen.copy(alpha = 0.15f)), contentAlignment = Alignment.Center) {
                    Icon(Icons.Filled.Check, null, Modifier.size(44.dp), tint = SuccessGreen)
                }
                Spacer(Modifier.height(Spacing.md))
                Text(BookingState.AWAITING_PAYMENT.labelFa, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black, textAlign = TextAlign.Center)
                Spacer(Modifier.height(Spacing.md))
                Surface(shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f)) {
                    Column(Modifier.padding(Spacing.md), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("${date.dayName} ${date.label} — ${slot?.time ?: ""}")
                        Text("${"%,d".format(service?.priceToman ?: 0)} ${s.toman}", fontWeight = FontWeight.Black, color = MaterialTheme.colorScheme.primary)
                    }
                }
                Spacer(Modifier.height(Spacing.lg))
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                Text("مبلغ قابل پرداخت در محل: ${"%,d".format(confirmedPrice)} ${s.toman}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center)
            }
            BookingState.CANCELLED, BookingState.REJECTED -> {
                Icon(Icons.Filled.Cancel, null, Modifier.size(56.dp), tint = MaterialTheme.colorScheme.error)
                Spacer(Modifier.height(Spacing.md))
                Text("درخواست نوبت لغو شده", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                Spacer(Modifier.height(Spacing.lg))
                Button(onClick = onDone, enabled = enabled, modifier = Modifier.fillMaxWidth()) { Text("بازگشت") }
            }
            else -> {
                Box(Modifier.size(84.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer), contentAlignment = Alignment.Center) {
                    Icon(Icons.Filled.Verified, null, Modifier.size(44.dp), tint = MaterialTheme.colorScheme.primary)
                }
                Spacer(Modifier.height(Spacing.md))
                Text("نوبت شما توسط آرایشگر تأیید شد", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black, textAlign = TextAlign.Center)
                Text("پرداخت در محل انجام می‌شود.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(Spacing.md))
                QrCode.encode("https://tiyma.ir/r/$bookingId", 380)?.let { bmp ->
                    androidx.compose.foundation.Image(bitmap = bmp.asImageBitmap(), contentDescription = "QR", modifier = Modifier.size(180.dp))
                }
                Spacer(Modifier.height(Spacing.lg))
                Button(onClick = { onDone() }, enabled = enabled, shape = RoundedCornerShape(Radius.pill), modifier = Modifier.fillMaxWidth().height(54.dp)) {
                    Text(s.myBookings, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
