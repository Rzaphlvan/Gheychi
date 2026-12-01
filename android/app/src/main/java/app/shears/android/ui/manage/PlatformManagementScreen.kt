package app.shears.android.ui.manage

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowForward
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Store
import androidx.compose.material.icons.filled.Wallet
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import app.shears.android.data.PlatformApi
import app.shears.android.data.PlatformApi.array
import app.shears.android.ui.designsystem.*
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.text.NumberFormat
import java.util.Locale

@Composable
fun PlatformManagementScreen(onBack: () -> Unit) {
    var tab by remember { mutableIntStateOf(0) }
    var platform by remember { mutableStateOf(JSONObject()) }
    var finances by remember { mutableStateOf(JSONObject()) }
    var reports by remember { mutableStateOf(JSONObject()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var message by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val tabs = listOf("نمای کلی", "شعب و تیم", "قراردادها", "برنامه", "امور مالی")

    suspend fun refresh() {
        loading = true; error = null
        try {
            platform = PlatformApi.platform()
            finances = PlatformApi.financialSummary()
            reports = PlatformApi.auditSummary()
        } catch (e: Exception) { error = e.message ?: "بارگیری از سرور انجام نشد." }
        finally { loading = false }
    }
    LaunchedEffect(Unit) { refresh() }

    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(horizontal = Spacing.sm, vertical = Spacing.xs), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, contentDescription = "بازگشت") }
            Column(Modifier.weight(1f)) {
                Text("مدیریت یکپارچه", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
                Text("داده مشترک وب و Android", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            IconButton(onClick = { scope.launch { refresh() } }) { Icon(Icons.Filled.Refresh, contentDescription = "تازه‌سازی") }
        }
        ScrollableTabRow(selectedTabIndex = tab, edgePadding = Spacing.md) {
            tabs.forEachIndexed { i, title -> Tab(selected = tab == i, onClick = { tab = i }, text = { Text(title) }) }
        }
        if (error != null) {
            Surface(Modifier.fillMaxWidth().padding(Spacing.md), color = MaterialTheme.colorScheme.errorContainer, shape = RoundedCornerShape(Radius.md)) {
                Text(error.orEmpty(), Modifier.padding(Spacing.md), color = MaterialTheme.colorScheme.onErrorContainer)
            }
        }
        if (message != null) Text(message.orEmpty(), Modifier.padding(horizontal = Spacing.md), color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
        if (loading && platform.length() == 0) {
            Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) { repeat(5) { SkeletonBox(Modifier.fillMaxWidth().height(76.dp)) } }
        } else {
            when (tab) {
                0 -> Overview(platform, finances, reports) { next -> tab = next }
                1 -> BranchTeam(platform)
                2 -> Contracts(platform, busy, { busy = true; error = null }, { json -> scope.launch { try { PlatformApi.contracts(json); message = "قرارداد در داده مشترک ثبت شد."; refresh() } catch (e: Exception) { error = e.message } finally { busy = false } } })
                3 -> Scheduling(platform, busy, { busy = true; error = null }, { json -> scope.launch { try { PlatformApi.schedule(json); message = "برنامه در داده مشترک ثبت شد."; refresh() } catch (e: Exception) { error = e.message } finally { busy = false } } })
                4 -> Finance(finances, busy, { busy = true; error = null }, { json -> scope.launch { try { PlatformApi.finance(json); message = "تراکنش در داده مشترک ثبت شد."; refresh() } catch (e: Exception) { error = e.message } finally { busy = false } } })
            }
        }
    }
}

@Composable
private fun Overview(platform: JSONObject, finances: JSONObject, reports: JSONObject, onTab: (Int) -> Unit) {
    val branches = platform.array("branches")
    val bookings = platform.array("bookings")
    val barberCount = platform.array("barbers").size
    val revenue = finances.optJSONObject("totals")?.optLong("revenue") ?: 0
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        item { Text("نمای کلی مجموعه", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
        item { Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            SummaryCard("شعب", branches.size.toString(), Modifier.weight(1f), Icons.Filled.Store)
            SummaryCard("آرایشگرها", barberCount.toString(), Modifier.weight(1f), Icons.Filled.CheckCircle)
        } }
        item { Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            SummaryCard("نوبت‌ها", bookings.size.toString(), Modifier.weight(1f), Icons.Filled.CalendarMonth)
            SummaryCard("درآمد", money(revenue), Modifier.weight(1f), Icons.Filled.Wallet)
        } }
        item { Text("مدیریت", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
        items(listOf("شعب و نقش‌های کارکنان" to 1, "قرارداد و پورسانت" to 2, "تقویم و مرخصی" to 3, "هزینه و تسویه" to 4)) { (title, index) ->
            Button(onClick = { onTab(index) }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md)) { Text(title) }
        }
        item { Text("رویدادهای مالی اخیر: ${reports.array("audit").size}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) }
    }
}

@Composable
private fun BranchTeam(platform: JSONObject) {
    val branches = platform.array("branches")
    val users = platform.array("users")
    val salons = platform.array("salons")
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        item { SectionTitle("مجموعه و سالن‌ها") }
        items(salons) { item -> InfoCard(item.optString("name"), item.optString("id")) }
        item { SectionTitle("شعبه‌ها · ${branches.size}") }
        items(branches) { item -> InfoCard(item.optString("name"), "${item.optString("address")} · ${item.optInt("chairCount")} صندلی") }
        item { SectionTitle("نقش‌ها · ${users.size}") }
        items(users) { item -> InfoCard(item.optString("name"), "${roleLabel(item.optString("role"))} · ${item.optString("phone")}") }
        item { SectionTitle("خدمات و قیمت‌ها") }
        items(platform.array("services")) { item -> InfoCard(item.optString("name"), "${money(item.optLong("basePrice"))} · ${item.optInt("durationMin")} دقیقه") }
    }
}

@Composable
private fun Contracts(platform: JSONObject, busy: Boolean, onBusy: () -> Unit, submit: (JSONObject) -> Unit) {
    val barbers = platform.array("barbers")
    val branches = platform.array("branches")
    var barber by remember { mutableStateOf(barbers.firstOrNull()?.optString("id").orEmpty()) }
    var branch by remember { mutableStateOf(branches.firstOrNull()?.optString("id").orEmpty()) }
    var model by remember { mutableStateOf("PERCENTAGE") }
    var barberPercent by remember { mutableStateOf("50") }
    var walkInPercent by remember { mutableStateOf("50") }
    var personalPercent by remember { mutableStateOf("70") }
    var rent by remember { mutableStateOf("0") }
    val contracts = platform.array("contracts")
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        item { SectionTitle("قرارداد جدید / تمدید") }
        item { Selection("آرایشگر", barbers.map { it.optString("id") to it.optString("name") }, barber) { barber = it } }
        item { Selection("شعبه", branches.map { it.optString("id") to it.optString("name") }, branch) { branch = it } }
        item { Selection("مدل همکاری", listOf("PERCENTAGE" to "پورسانت", "FIXED_RENT" to "اجاره ثابت", "HYBRID" to "اجاره + پورسانت", "CUSTOM" to "سفارشی"), model) { model = it } }
        item { NumberField("سهم آرایشگر ٪", barberPercent) { barberPercent = it } }
        item { NumberField("پورسانت مشتری گذری ٪", walkInPercent) { walkInPercent = it } }
        item { NumberField("پورسانت مشتری شخصی ٪", personalPercent) { personalPercent = it } }
        item { NumberField("اجاره ماهانه (تومان)", rent) { rent = it } }
        item {
            Button(enabled = !busy && barber.isNotBlank() && branch.isNotBlank(), onClick = {
                onBusy()
                val terms = JSONObject().put("barberPercent", barberPercent.toDoubleOrNull() ?: 50.0)
                    .put("sourcePercent", JSONObject().put("WALK_IN", walkInPercent.toDoubleOrNull() ?: 50.0).put("PERSONAL", personalPercent.toDoubleOrNull() ?: 70.0))
                    .put("rentMonthly", rent.toLongOrNull() ?: 0).put("rentDueDay", 5)
                submit(JSONObject().put("barberId", barber).put("branchId", branch).put("model", model).put("terms", terms))
            }, modifier = Modifier.fillMaxWidth()) { Text(if (busy) "در حال ثبت…" else "ذخیره قرارداد") }
        }
        item { SectionTitle("تاریخچه قراردادها") }
        items(contracts) { item ->
            val terms = item.optJSONObject("terms") ?: JSONObject()
            InfoCard("${item.optString("barberName")} · ${item.optString("branchName")}", "${modelLabel(item.optString("model"))} · ${terms.optInt("barberPercent", 0)}٪ · ${item.optString("status")}")
        }
    }
}

private data class SalonInterval(val startMin: Int, val endMin: Int)
private data class SalonDayHours(val open: Boolean, val intervals: List<SalonInterval>)

@Composable
private fun Scheduling(platform: JSONObject, busy: Boolean, onBusy: () -> Unit, submit: (JSONObject) -> Unit) {
    val barbers = platform.array("barbers")
    val branches = platform.array("branches")
    val salons = platform.array("salons")
    var barber by remember { mutableStateOf(barbers.firstOrNull()?.optString("id").orEmpty()) }
    var branch by remember { mutableStateOf(branches.firstOrNull()?.optString("id").orEmpty()) }
    var weekday by remember { mutableIntStateOf(6) }
    var start by remember { mutableStateOf("09:00") }
    var end by remember { mutableStateOf("21:00") }
    var leaveDate by remember { mutableStateOf("") }
    var holidayDate by remember { mutableStateOf("") }
    var title by remember { mutableStateOf("") }
    var salonId by remember { mutableStateOf(salons.firstOrNull()?.optString("id").orEmpty()) }
    val selectedSalon = salons.firstOrNull { it.optString("id") == salonId }
    val savedHours = selectedSalon?.optJSONObject("settings")?.optJSONObject("workingHours")
    val salonHours = remember(salonId, savedHours?.toString()) {
        mutableStateListOf<SalonDayHours>().apply {
            repeat(7) { day ->
                val saved = savedHours?.optJSONObject(day.toString())
                val open = saved?.optBoolean("open") ?: (day != 6)
                val storedIntervals = saved?.optJSONArray("intervals")
                val intervals = if (storedIntervals != null) (0 until storedIntervals.length()).mapNotNull { index ->
                    storedIntervals.optJSONObject(index)?.let { SalonInterval(it.optInt("startMin"), it.optInt("endMin")) }
                } else if (open) listOf(SalonInterval(540, 720), SalonInterval(840, 1320)) else emptyList()
                add(SalonDayHours(open, intervals))
            }
        }
    }
    val schedules = platform.array("schedules")
    val holidays = platform.array("holidays")
    val leaves = platform.array("leaves")
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        item { SectionTitle("ساعت کاری آرایشگاه") }
        if (salons.isNotEmpty()) item { Selection("آرایشگاه", salons.map { it.optString("id") to it.optString("name") }, salonId) { salonId = it } }
        item { Selection("روز ساعت کاری", listOf("0" to "شنبه", "1" to "یکشنبه", "2" to "دوشنبه", "3" to "سه‌شنبه", "4" to "چهارشنبه", "5" to "پنجشنبه", "6" to "جمعه"), weekday.toString()) { weekday = it.toIntOrNull() ?: 6 } }
        val hoursForDay = salonHours.getOrNull(weekday) ?: SalonDayHours(false, emptyList())
        item { OutlinedButton(onClick = { salonHours[weekday] = if (hoursForDay.open) hoursForDay.copy(open = false, intervals = emptyList()) else hoursForDay.copy(open = true, intervals = hoursForDay.intervals.ifEmpty { listOf(SalonInterval(540, 720), SalonInterval(840, 1320)) }) }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md)) { Text(if (hoursForDay.open) "آرایشگاه باز است · برای تعطیلی لمس کنید" else "آرایشگاه تعطیل است · برای باز بودن لمس کنید") } }
        if (hoursForDay.open) {
            items(hoursForDay.intervals.size) { index ->
                val interval = hoursForDay.intervals[index]
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                    TimeField("شروع بازه ${index + 1}", time(interval.startMin), Modifier.weight(1f)) { value -> salonHours[weekday] = hoursForDay.copy(intervals = hoursForDay.intervals.toMutableList().also { it[index] = interval.copy(startMin = minutes(value)) }) }
                    TimeField("پایان", time(interval.endMin), Modifier.weight(1f)) { value -> salonHours[weekday] = hoursForDay.copy(intervals = hoursForDay.intervals.toMutableList().also { it[index] = interval.copy(endMin = minutes(value)) }) }
                    IconButton(enabled = hoursForDay.intervals.size > 1, onClick = { salonHours[weekday] = hoursForDay.copy(intervals = hoursForDay.intervals.filterIndexed { part, _ -> part != index }) }) { Icon(Icons.Filled.Remove, contentDescription = "حذف بازه") }
                }
            }
            item { Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                OutlinedButton(enabled = hoursForDay.intervals.size < 6, onClick = {
                    val lastEnd = hoursForDay.intervals.lastOrNull()?.endMin ?: 540
                    val startMin = (lastEnd + 60).coerceAtMost(1380)
                    val endMin = (startMin + 120).coerceAtMost(1440)
                    if (endMin > startMin) salonHours[weekday] = hoursForDay.copy(intervals = hoursForDay.intervals + SalonInterval(startMin, endMin))
                }) { Icon(Icons.Filled.Add, contentDescription = null); Text("افزودن بازه") }
                if (hoursForDay.intervals.size > 1) Text("فاصلهٔ بین بازه‌ها زمان استراحت و غیرقابل رزرو است.", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            } }
        }
        val validDay = !hoursForDay.open || (hoursForDay.intervals.isNotEmpty() && hoursForDay.intervals.all { it.startMin >= 0 && it.endMin <= 1440 && it.endMin > it.startMin } && hoursForDay.intervals.zipWithNext().all { (a, b) -> b.startMin >= a.endMin })
        item { Button(enabled = !busy && salonId.isNotBlank() && validDay, onClick = {
            onBusy()
            val value = JSONObject()
            salonHours.forEachIndexed { day, hours ->
                val intervals = JSONArray().apply { hours.intervals.forEach { put(JSONObject().put("startMin", it.startMin).put("endMin", it.endMin)) } }
                value.put(day.toString(), JSONObject().put("open", hours.open).put("intervals", intervals).put("startMin", hours.intervals.firstOrNull()?.startMin ?: 540).put("endMin", hours.intervals.lastOrNull()?.endMin ?: 1320))
            }
            submit(JSONObject().put("type", "salonHours").put("salonId", salonId).put("workingHours", value))
        }, modifier = Modifier.fillMaxWidth()) { Text(if (busy) "در حال ثبت…" else "ذخیره ساعت کاری آرایشگاه") } }
        item { Text("این ساعت‌ها در کنار شیفت هر آرایشگر اعمال می‌شوند؛ زمان‌های بین بازه‌ها برای رزرو نمایش داده نمی‌شوند.", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
        item { SectionTitle("برنامه کاری مستقل آرایشگر") }
        item { Text("برای برنامه هفتگی سالن و زمان استراحت، بخش «ساعت کاری آرایشگاه» را بالا تنظیم کنید. این بخش فقط شیفت آرایشگر را در یک شعبه ثبت می‌کند.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
        item { Selection("آرایشگر", barbers.map { it.optString("id") to it.optString("name") }, barber) { barber = it } }
        item { Selection("شعبه", branches.map { it.optString("id") to it.optString("name") }, branch) { branch = it } }
        item { Selection("روز هفته", listOf("0" to "شنبه", "1" to "یکشنبه", "2" to "دوشنبه", "3" to "سه‌شنبه", "4" to "چهارشنبه", "5" to "پنجشنبه", "6" to "جمعه"), weekday.toString()) { weekday = it.toIntOrNull() ?: 6 } }
        item { Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) { TimeField("شروع", start, Modifier.weight(1f)) { start = it }; TimeField("پایان", end, Modifier.weight(1f)) { end = it } } }
        item { Button(enabled = !busy && barber.isNotBlank() && branch.isNotBlank(), onClick = { onBusy(); submit(JSONObject().put("type", "schedule").put("barberId", barber).put("branchId", branch).put("weekday", weekday).put("startMin", minutes(start)).put("endMin", minutes(end))) }, modifier = Modifier.fillMaxWidth()) { Text("ذخیره شیفت آرایشگر") } }
        item { SectionTitle("ثبت مرخصی آرایشگر") }
        item { DateField("تاریخ میلادی (yyyy-MM-dd)", leaveDate) { leaveDate = it } }
        item { Button(enabled = !busy && leaveDate.length == 10 && barber.isNotBlank(), onClick = { onBusy(); submit(JSONObject().put("type", "leave").put("barberId", barber).put("branchId", branch).put("date", leaveDate).put("startMin", 0).put("endMin", 1440).put("reason", "مرخصی")) }, modifier = Modifier.fillMaxWidth()) { Text("ثبت مرخصی") } }
        item { SectionTitle("تعطیلی اختصاصی سالن/شعبه") }
        item { DateField("تاریخ میلادی", holidayDate) { holidayDate = it } }
        item { OutlinedTextField(title, { title = it }, label = { Text("عنوان تعطیلی") }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md)) }
        item { Button(enabled = !busy && holidayDate.length == 10 && title.isNotBlank(), onClick = { onBusy(); submit(JSONObject().put("type", "holiday").put("date", holidayDate).put("title", title).put("branchId", branch)) }, modifier = Modifier.fillMaxWidth()) { Text("ثبت تعطیلی") } }
        item { SectionTitle("تقویم تعطیلات رسمی ایران") }
        items(holidays) { InfoCard(it.optString("title"), "${it.optString("date")} · ${if (it.optBoolean("shared")) "سراسری" else "اختصاصی"}") }
        item { SectionTitle("برنامه‌ها · ${schedules.size} · مرخصی‌ها · ${leaves.size}") }
        items(schedules) { InfoCard(it.optString("barberName"), "${it.optString("branchId")} · روز ${it.optInt("weekday")} · ${time(it.optInt("startMin"))}–${time(it.optInt("endMin"))}") }
        items(leaves) { InfoCard("مرخصی · ${it.optString("barberName")}", "${it.optString("date")} · ${it.optString("status")}") }
    }
}

@Composable
private fun Finance(finances: JSONObject, busy: Boolean, onBusy: () -> Unit, submit: (JSONObject) -> Unit) {
    var amount by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var period by remember { mutableStateOf("DAILY") }
    var date by remember { mutableStateOf(java.time.LocalDate.now().toString()) }
    val totals = finances.optJSONObject("totals") ?: JSONObject()
    val ledger = finances.array("ledger")
    val rentDue = finances.array("rentDue")
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
        item { SectionTitle("درآمد، کیف پول و بدهی") }
        item { SummaryCard("درآمد", money(totals.optLong("revenue")), Modifier.fillMaxWidth(), Icons.Filled.Wallet) }
        item { SummaryCard("پورسانت", money(totals.optLong("barberCommission")), Modifier.fillMaxWidth(), Icons.Filled.CheckCircle) }
        item { SectionTitle("تسویه روزانه / هفتگی / ماهانه") }
        item { Selection("دوره تسویه", listOf("DAILY" to "روزانه", "WEEKLY" to "هفتگی", "MONTHLY" to "ماهانه"), period) { period = it } }
        item { DateField("تاریخ شروع", date) { date = it } }
        item { NumberField("مبلغ تسویه (تومان)", amount) { amount = it } }
        item { OutlinedTextField(description, { description = it }, label = { Text("شرح") }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md)) }
        item { Button(enabled = !busy && amount.toLongOrNull() != null, onClick = { onBusy(); submit(JSONObject().put("type", "settlement").put("periodType", period).put("periodStart", date).put("periodEnd", date).put("amount", amount.toLongOrNull() ?: 0).put("description", description)) }, modifier = Modifier.fillMaxWidth()) { Text(if (busy) "در حال ثبت…" else "ثبت تسویه") } }
        item { SectionTitle("اجاره سررسیدشده · ${rentDue.size}") }
        items(rentDue) { InfoCard("${it.optString("barberName")} · ${it.optString("branchName")}", "${money(it.optLong("amount"))} · سررسید ${it.optString("dueDate")}") }
        item { SectionTitle("گردش حساب · ${ledger.size}") }
        items(ledger) { InfoCard(it.optString("description"), "${it.optString("kind")} · ${money(it.optLong("amount"))} · ${it.optString("status")}") }
    }
}

@Composable
private fun SummaryCard(title: String, value: String, modifier: Modifier = Modifier, icon: androidx.compose.ui.graphics.vector.ImageVector) {
    Surface(modifier, shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = .55f)) {
        Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, null, tint = MaterialTheme.colorScheme.primary)
            Spacer(Modifier.width(Spacing.sm))
            Column { Text(title, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant); Text(value, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Black) }
        }
    }
}

@Composable private fun SectionTitle(value: String) { Text(value, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Black, modifier = Modifier.padding(top = Spacing.sm)) }
@Composable private fun InfoCard(title: String, sub: String) { Surface(Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = .45f)) { Column(Modifier.padding(Spacing.md)) { Text(title, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium); if (sub.isNotBlank()) Text(sub, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant) } } }
@Composable private fun NumberField(label: String, value: String, onChange: (String) -> Unit) { OutlinedTextField(value, onChange, label = { Text(label) }, modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), shape = RoundedCornerShape(Radius.md), singleLine = true) }
@Composable private fun DateField(label: String, value: String, onChange: (String) -> Unit) { OutlinedTextField(value, onChange, label = { Text(label) }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md), singleLine = true) }
@Composable private fun TimeField(label: String, value: String, modifier: Modifier = Modifier.fillMaxWidth(), onChange: (String) -> Unit) { OutlinedTextField(value, onChange, label = { Text(label) }, modifier = modifier, shape = RoundedCornerShape(Radius.md), singleLine = true) }
@Composable private fun Selection(label: String, items: List<Pair<String, String>>, selected: String, onSelect: (String) -> Unit) { var expanded by remember { mutableStateOf(false) }; Box { OutlinedButton(onClick = { expanded = true }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(Radius.md)) { Text("$label: ${items.firstOrNull { it.first == selected }?.second ?: "انتخاب"}") }; DropdownMenu(expanded, { expanded = false }) { items.forEach { (id, title) -> DropdownMenuItem(text = { Text(title) }, onClick = { onSelect(id); expanded = false }) } } } }
private fun roleLabel(role: String) = when(role) { "ORG_OWNER" -> "مالک مجموعه"; "SALON_MANAGER" -> "مدیر سالن"; "BARBER" -> "آرایشگر"; "RECEPTIONIST" -> "پذیرش"; "ACCOUNTANT" -> "حسابدار"; "CLIENT" -> "مشتری"; else -> role }
private fun modelLabel(model: String) = when(model) { "PERCENTAGE" -> "پورسانتی"; "FIXED_RENT" -> "اجاره ثابت"; "HYBRID" -> "اجاره + پورسانت"; else -> "سفارشی" }
private fun money(amount: Long): String = NumberFormat.getNumberInstance(Locale("fa", "IR")).format(amount) + " تومان"
private fun minutes(value: String): Int { val parts = value.split(":"); return (parts.getOrNull(0)?.toIntOrNull() ?: 0) * 60 + (parts.getOrNull(1)?.toIntOrNull() ?: 0) }
private fun time(min: Int): String = "%02d:%02d".format(min / 60, min % 60)
