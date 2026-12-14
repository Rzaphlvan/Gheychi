package ir.tiyma.app.ui

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.launch
import ir.tiyma.app.data.BookingRecord
import ir.tiyma.app.data.MockData
import ir.tiyma.app.data.PlatformApi
import ir.tiyma.app.data.Role
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject

/** App-wide state: session, role, follows, bookings. */
class AppViewModel : ViewModel() {
    var role by mutableStateOf(Role.CLIENT)
        private set
    var loggedIn by mutableStateOf(false)
        private set

    var selectedTab by mutableStateOf(0)
    var openBarberId by mutableStateOf<String?>(null)
    var bookingBarberId by mutableStateOf<String?>(null)

    val following = mutableStateOf(setOf("b3"))

    /** Global content loading — screens show shimmer skeletons while true. */
    var loading by mutableStateOf(true)
    var bookingRows by mutableStateOf<List<JSONObject>>(emptyList())
        private set
    var bookingLoading by mutableStateOf(false)
        private set
    var bookingError by mutableStateOf<String?>(null)
        private set
    var barberRows by mutableStateOf<List<ir.tiyma.app.data.Barber>>(emptyList())
        private set
    var barberLoading by mutableStateOf(false)
        private set
    var barberError by mutableStateOf<String?>(null)
        private set
    // Network requests start after MainActivity has restored and validated the saved tenant context.
    fun login(r: Role) { role = r; loggedIn = true; selectedTab = 0; loading = true; refreshBookings(); refreshBarbers() }

    fun refreshBarbers() {
        viewModelScope.launch {
            barberLoading = true
            try {
                barberRows = PlatformApi.barbers()
                barberError = null
            } catch (e: Exception) {
                barberError = e.message ?: "آرایشگرها از سرور بارگیری نشدند."
            } finally { barberLoading = false }
        }
    }

    fun refreshBookings(date: String? = null) {
        viewModelScope.launch {
            bookingLoading = true
            try {
                bookingRows = withContext(Dispatchers.IO) {
                    PlatformApi.bookings(date).getJSONArray("bookings").let { a -> (0 until a.length()).mapNotNull { a.optJSONObject(it) } }
                }
                bookingError = null
            } catch (e: Exception) {
                bookingError = e.message ?: "نوبت‌ها از سرور بارگیری نشدند."
            } finally {
                bookingLoading = false
                loading = false
            }
        }
    }

    fun cancelBooking(id: String, onResult: (String?) -> Unit = {}) {
        viewModelScope.launch {
            try { PlatformApi.cancelBooking(id); refreshBookings(); onResult(null) }
            catch (e: Exception) { onResult(e.message ?: "لغو نوبت انجام نشد.") }
        }
    }

    fun updateBookingStatus(id: String, status: String) {
        viewModelScope.launch {
            try {
                withContext(Dispatchers.IO) { PlatformApi.updateBooking(id, status) }
                refreshBookings()
            } catch (e: Exception) {
                bookingError = e.message ?: "وضعیت نوبت به‌روزرسانی نشد."
            }
        }
    }

    fun toggleFollow(barberId: String) {
        val f = following.value
        following.value = if (barberId in f) f - barberId else f + barberId
    }

    fun bookingsForRole(): List<BookingRecord> {
        if (PlatformApi.currentToken() != null || bookingRows.isNotEmpty()) return bookingRows.mapNotNull { row ->
            val status = when (row.optString("status")) { "DONE" -> BookingRecord.Status.DONE; "CANCELED", "CANCELLED", "NO_SHOW" -> BookingRecord.Status.CANCELLED; else -> BookingRecord.Status.UPCOMING }
            BookingRecord(row.optString("id"), row.optString("code"), row.optString("barberName"), row.optString("serviceName"), row.optString("date"), row.optInt("startMin").let { "%02d:%02d".format(it / 60, it % 60) }, row.optInt("price") - row.optInt("discount"), status, row.optString("source"), row.optString("customerName"), row.optString("status"))
        }
        return emptyList()
    }
}
