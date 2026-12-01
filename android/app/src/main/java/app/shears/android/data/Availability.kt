package app.shears.android.data

import app.shears.android.util.Jalali

/**
 * Booking engine — availability, slot states and the reservation lifecycle.
 *
 * Lifecycle:   PENDING ──barber accepts──▶ AWAITING_PAYMENT ──pay──▶ CONFIRMED ──▶ COMPLETED
 *                  │                              │
 *                  └──barber rejects / client cancels──▶ CANCELLED
 */
enum class BookingState(val labelFa: String) {
    PENDING("در انتظار تایید آرایشگر"),
    AWAITING_PAYMENT("تایید شد — در انتظار پرداخت"),
    CONFIRMED("تایید نهایی شد"),
    COMPLETED("انجام شد"),
    CANCELLED("لغو شد"),
    REJECTED("رد شد"),
}

enum class SlotState { FREE, BEST, BUSY, BREAK }

data class TimeSlot(val time: String, val state: SlotState, val priceToman: Int, val startMin: Int = -1) {
    val available: Boolean get() = state == SlotState.FREE || state == SlotState.BEST
}

object Availability {

    /** All daily slot labels (30-min grid, 09:00–20:00). */
    private val grid = listOf(
        "۰۹:۰۰", "۰۹:۳۰", "۱۰:۰۰", "۱۰:۳۰", "۱۱:۰۰", "۱۱:۳۰",
        "۱۲:۰۰", "۱۲:۳۰", "۱۳:۰۰", "۱۳:۳۰",             // lunch block
        "۱۴:۰۰", "۱۴:۳۰", "۱۵:۰۰", "۱۵:۳۰", "۱۶:۰۰", "۱۶:۳۰",
        "۱۷:۰۰", "۱۷:۳۰", "۱۸:۰۰", "۱۸:۳۰", "۱۹:۰۰", "۱۹:۳۰",
    )

    /**
     * Deterministic availability for a barber + Jalali date.
     * Holidays: closed (all busy). Otherwise a stable pseudo-random mix
     * so the same screen always shows the same schedule.
     */
    fun slotsFor(barberId: String, date: Jalali.JalaliDate, priceToman: Int = 171_000): List<TimeSlot> {
        if (date.isHoliday) return grid.map { TimeSlot(it, SlotState.BUSY, priceToman) }
        val seed = (barberId.hashCode() * 31 + date.jm * 100 + date.jd)
        return grid.mapIndexed { i, t ->
            val h = Math.floorMod(seed * 7 + i * 13, 10)
            val state = when {
                i in 7..9 -> SlotState.BREAK            // ناهار
                h in 0..2 -> SlotState.BUSY
                h == 3 -> SlotState.BEST                 // بهترین زمان (خلوت‌ترین)
                else -> SlotState.FREE
            }
            TimeSlot(t, state, priceToman)
        }
    }

    /** First free/best slots as quick suggestion. */
    fun bestSlots(barberId: String, date: Jalali.JalaliDate, n: Int = 3): List<TimeSlot> =
        slotsFor(barberId, date).filter { it.state == SlotState.BEST || it.state == SlotState.FREE }.take(n)

    /** Reservation request → demo acceptance after a short wait. */
    fun submitRequest(): BookingState = BookingState.PENDING
}
