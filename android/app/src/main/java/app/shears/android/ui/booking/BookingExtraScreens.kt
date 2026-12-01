package app.shears.android.ui.booking

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.shears.android.data.BookingRecord
import app.shears.android.data.PlatformApi
import kotlinx.coroutines.launch
import app.shears.android.ui.designsystem.*
import app.shears.android.ui.theme.Brass
import app.shears.android.ui.theme.TonicGreen
import app.shears.android.util.QrCode

/** 13. Booking detail — ticket + QR + actions. */
@Composable
fun BookingDetailScreen(bookingId: String, onBack: () -> Unit) {
    val s = LocalStrings.current
    val scope = rememberCoroutineScope()
    var record by remember(bookingId) { mutableStateOf<org.json.JSONObject?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(bookingId) { loadBooking(bookingId) { row, message -> record = row; error = message } }
    val b = record?.let { row ->
        val status = when (row.optString("status")) { "DONE" -> BookingRecord.Status.DONE; "CANCELED", "CANCELLED", "NO_SHOW" -> BookingRecord.Status.CANCELLED; else -> BookingRecord.Status.UPCOMING }
        val start = row.optInt("startMin"); BookingRecord(row.optString("id"), row.optString("code"), row.optString("barberName"), row.optString("serviceName"), row.optString("date"), "%02d:%02d".format(start/60,start%60), row.optInt("price") - row.optInt("discount"), status, row.optString("source"), row.optString("customerName"))
    }
    if (b == null) { Column(Modifier.fillMaxSize().padding(Spacing.lg), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) { Text(error ?: "در حال بارگیری نوبت…"); TextButton(onClick = onBack) { Text("بازگشت") } }; return }

    Column(Modifier.fillMaxSize().statusBarsPadding().verticalScroll(rememberScrollState())) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            Text(b.code, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
        }
        Surface(
            shape = RoundedCornerShape(Radius.lg),
            color = MaterialTheme.colorScheme.surface,
            shadowElevation = 8.dp,
            modifier = Modifier.fillMaxWidth().padding(Spacing.md),
        ) {
            Column(Modifier.padding(Spacing.lg), horizontalAlignment = Alignment.CenterHorizontally) {
                Box(
                    Modifier.fillMaxWidth().height(90.dp).clip(RoundedCornerShape(Radius.md))
                        .background(Brush.horizontalGradient(listOf(TonicGreen, Brass))),
                    contentAlignment = Alignment.Center,
                ) { Text("💈", fontSize = 40.sp) }
                Spacer(Modifier.height(Spacing.md))
                Text(b.serviceName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
                Text(b.barberName, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(Spacing.lg))
                DetailRow(s.status, record?.optString("status") ?: b.status.name)
                DetailRow("تاریخ", "${record?.optString("date") ?: b.date} — ${b.time}")
                DetailRow(s.payment, b.payment)
                DetailRow(s.price, "${"%,d".format(b.priceToman)} ${s.toman}")
                HorizontalDivider(Modifier.padding(vertical = Spacing.md))
                QrCode.encode("https://shears.app/r/${b.code}", 420)?.let { bmp ->
                    Image(bitmap = bmp.asImageBitmap(), contentDescription = s.qrCode, modifier = Modifier.size(190.dp))
                }
                Text(s.qrCode, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        if (b.status == BookingRecord.Status.UPCOMING && record != null) Button(onClick = { scope.launch { try { PlatformApi.cancelBooking(bookingId); loadBooking(bookingId) { row, message -> record = row; error = message } } catch (e: Exception) { error = e.message ?: "لغو انجام نشد." } } }, shape = RoundedCornerShape(Radius.md), modifier = Modifier.fillMaxWidth().padding(horizontal = Spacing.md).height(50.dp), colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error)) { Text("لغو نوبت") }
        error?.let { Text(it, Modifier.padding(Spacing.md), color = MaterialTheme.colorScheme.error) }
        Row(Modifier.fillMaxWidth().padding(Spacing.md), horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
            OutlinedButton(onClick = onBack, shape = RoundedCornerShape(Radius.md), modifier = Modifier.weight(1f).height(50.dp)) { Icon(Icons.Filled.Share, null, Modifier.size(18.dp)); Spacer(Modifier.width(Spacing.sm)); Text(s.share) }
        }
    }
}

private suspend fun loadBooking(id: String, onResult: (org.json.JSONObject?, String?) -> Unit) {
    try {
        val items = PlatformApi.bookings(id = id).getJSONArray("bookings")
        val row = if (items.length() > 0) items.getJSONObject(0) else null
        onResult(row, if (row == null) "این نوبت پیدا نشد." else null)
    } catch (e: Exception) { onResult(null, e.message ?: "نوبت بارگیری نشد.") }
}

@Composable
private fun DetailRow(label: String, value: String) {
    Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
        Text(value, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodyMedium)
    }
}

/** 12. Checkout — summary, payment methods, pay button. */
@Composable
fun CheckoutScreen(onPaid: () -> Unit, onBack: () -> Unit) {
    val s = LocalStrings.current
    var payment by remember { mutableStateOf(s.payOnline) }
    val total = 171_000

    Column(Modifier.fillMaxSize().statusBarsPadding().verticalScroll(rememberScrollState())) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            Text(s.payment, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
        }
        Surface(shape = RoundedCornerShape(Radius.lg), color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f), modifier = Modifier.fillMaxWidth().padding(Spacing.md)) {
            Column(Modifier.padding(Spacing.lg)) {
                DetailRow(s.barber, "رضا محمدی — سالن قیچی")
                DetailRow(s.chooseService, "اصلاح مو (کلاسیک)")
                DetailRow(s.chooseTime, "۱۴۰۴/۰۹/۰۸ — ۱۰:۳۰")
                HorizontalDivider(Modifier.padding(vertical = Spacing.sm))
                DetailRow(s.total, "${"%,d".format(total)} ${s.toman}")
            }
        }
        Text(s.payment, fontWeight = FontWeight.Bold, modifier = Modifier.padding(Spacing.md))
        listOf(
            Triple(s.payOnline, Icons.Filled.CreditCard, "پرداخت امن درگاه"),
            Triple(s.payCard, Icons.Filled.AccountBalance, "کارت به کارت"),
            Triple(s.payCash, Icons.Filled.Payments, "پرداخت در سالن"),
            Triple(s.wallet, Icons.Filled.AccountBalanceWallet, "موجودی ۲,۴۵۰,۰۰۰"),
        ).forEach { (m, icon, sub) ->
            val selected = payment == m
            Surface(
                shape = RoundedCornerShape(Radius.md),
                color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f),
                modifier = Modifier.fillMaxWidth().padding(horizontal = Spacing.md, vertical = 4.dp)
                    .clip(RoundedCornerShape(Radius.md)),
            ) {
                Row(Modifier.padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
                    Icon(icon, null, tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.width(Spacing.md))
                    Column(Modifier.weight(1f)) {
                        Text(m, fontWeight = FontWeight.Bold)
                        Text(sub, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    RadioButton(selected = selected, onClick = { payment = m })
                }
            }
        }
        Button(
            onClick = onPaid,
            shape = RoundedCornerShape(Radius.md),
            modifier = Modifier.fillMaxWidth().padding(Spacing.lg).height(56.dp),
        ) {
            Icon(Icons.Filled.Lock, null, Modifier.size(18.dp))
            Spacer(Modifier.width(Spacing.sm))
            Text("${s.confirm} — ${"%,d".format(total)} ${s.toman}", fontWeight = FontWeight.Bold)
        }
    }
}
