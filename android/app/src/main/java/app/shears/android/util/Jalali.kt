package app.shears.android.util

import android.icu.util.Calendar as IcuCalendar
import android.icu.util.ULocale
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone as JavaTimeZone

/** Shamsi calendar conversions backed by Android ICU's Persian calendar. */
object Jalali {
    private val persianLocale = ULocale("fa_IR@calendar=persian")

    val monthNames = listOf(
        "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
        "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
    )
    val dayNames = listOf("شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه")

    private fun calendar(): IcuCalendar = IcuCalendar.getInstance(android.icu.util.TimeZone.getTimeZone("Asia/Tehran"), persianLocale)
    private fun javaTehranZone(): JavaTimeZone = JavaTimeZone.getTimeZone("Asia/Tehran")

    /** Gregorian (1-based month) → Jalali [year, month, day]. */
    fun toJalali(gy: Int, gm: Int, gd: Int): IntArray {
        val source = Calendar.getInstance(javaTehranZone(), Locale.ROOT)
        source.clear()
        source.set(gy, gm - 1, gd, 12, 0, 0)
        val persian = calendar().apply { timeInMillis = source.timeInMillis }
        return intArrayOf(persian.get(Calendar.YEAR), persian.get(Calendar.MONTH) + 1, persian.get(Calendar.DAY_OF_MONTH))
    }

    /** Jalali (1-based month) → Gregorian [year, month, day]. */
    fun toGregorian(jy: Int, jm: Int, jd: Int): IntArray {
        require(jm in 1..12) { "Jalali month must be 1..12: $jm" }
        val persian = calendar()
        persian.clear()
        persian.set(Calendar.YEAR, jy)
        persian.set(Calendar.MONTH, jm - 1)
        persian.set(Calendar.DAY_OF_MONTH, jd)
        persian.set(Calendar.HOUR_OF_DAY, 12)
        val gregorian = Calendar.getInstance(javaTehranZone(), Locale.ROOT)
        gregorian.timeInMillis = persian.timeInMillis
        return intArrayOf(gregorian.get(Calendar.YEAR), gregorian.get(Calendar.MONTH) + 1, gregorian.get(Calendar.DAY_OF_MONTH))
    }

    fun monthLength(jy: Int, jm: Int): Int {
        require(jm in 1..12) { "Jalali month must be 1..12: $jm" }
        val c = calendar()
        c.clear()
        c.set(Calendar.YEAR, jy)
        c.set(Calendar.MONTH, jm - 1)
        c.set(Calendar.DAY_OF_MONTH, 1)
        return c.getActualMaximum(Calendar.DAY_OF_MONTH)
    }

    fun fa(n: Int): String = n.toString().map { "۰۱۲۳۴۵۶۷۸۹"[it.digitToInt()] }.joinToString("")

    val fixedHolidays = setOf(
        "1/1", "1/2", "1/3", "1/4", "1/12", "1/13",
        "3/14", "3/15", "11/22", "12/29",
    )

    data class JalaliDate(
        val jy: Int, val jm: Int, val jd: Int,
        val dayName: String, val dayOfWeek: Int,
        val isHoliday: Boolean, val holidayLabel: String?,
    ) {
        val monthName: String get() = monthNames.getOrElse(jm - 1) { "" }
        val label: String get() = "${fa(jd)} $monthName"
        val key: String get() = "$jm/$jd"
    }

    fun today(): JalaliDate {
        val now = Calendar.getInstance(javaTehranZone())
        return fromGregorian(now.get(Calendar.YEAR), now.get(Calendar.MONTH) + 1, now.get(Calendar.DAY_OF_MONTH))
    }

    fun fromGregorian(gy: Int, gm: Int, gd: Int): JalaliDate {
        val p = calendar()
        val g = Calendar.getInstance(javaTehranZone(), Locale.ROOT)
        g.clear()
        g.set(gy, gm - 1, gd, 12, 0, 0)
        p.time = Date(g.timeInMillis)

        val jy = p.get(Calendar.YEAR)
        val jm = (p.get(Calendar.MONTH) + 1).coerceIn(1, 12)
        val jd = p.get(Calendar.DAY_OF_MONTH)
        // Gregorian Calendar: Sunday=1, Saturday=7. Iran week starts Saturday.
        val gregorianDow = g.get(Calendar.DAY_OF_WEEK)
        val dow = when (gregorianDow) {
            Calendar.SATURDAY -> 0
            Calendar.SUNDAY -> 1
            Calendar.MONDAY -> 2
            Calendar.TUESDAY -> 3
            Calendar.WEDNESDAY -> 4
            Calendar.THURSDAY -> 5
            else -> 6 // Friday
        }
        val friday = dow == 6
        val fixed = "$jm/$jd" in fixedHolidays
        return JalaliDate(
            jy, jm, jd, dayNames[dow], dow,
            isHoliday = fixed || friday,
            holidayLabel = when {
                friday -> "جمعه"
                fixed -> "تعطیل رسمی"
                else -> null
            },
        )
    }

    fun nextDays(count: Int): List<JalaliDate> {
        val result = ArrayList<JalaliDate>(count)
        val g = Calendar.getInstance(javaTehranZone())
        for (i in 0 until count) {
            result += fromGregorian(g.get(Calendar.YEAR), g.get(Calendar.MONTH) + 1, g.get(Calendar.DAY_OF_MONTH))
            g.add(Calendar.DAY_OF_MONTH, 1)
        }
        return result
    }
}
