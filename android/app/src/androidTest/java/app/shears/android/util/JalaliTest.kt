package app.shears.android.util

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class JalaliTest {
    @Test fun convertsGregorianDatesToValidPersianMonths() {
        listOf(
            Triple(2026, 11, 29),
            Triple(2026, 3, 21),
            Triple(2025, 3, 20),
            Triple(2000, 1, 1),
            Triple(2030, 12, 31),
        ).forEach { (y, m, d) ->
            val result = Jalali.toJalali(y, m, d)
            assertTrue("month must be in 1..12 for $y-$m-$d: ${result[1]}", result[1] in 1..12)
            assertTrue("day must be in 1..31 for $y-$m-$d: ${result[2]}", result[2] in 1..31)
        }
    }

    @Test fun conversionRoundTrips() {
        listOf(Triple(2026, 11, 29), Triple(2026, 3, 21), Triple(2025, 3, 20)).forEach { (y, m, d) ->
            val j = Jalali.toJalali(y, m, d)
            val g = Jalali.toGregorian(j[0], j[1], j[2])
            assertEquals(y, g[0])
            assertEquals(m, g[1])
            assertEquals(d, g[2])
        }
    }

    @Test fun nextDaysAlwaysHaveValidMonthNames() {
        val days = Jalali.nextDays(30)
        assertEquals(30, days.size)
        days.forEach {
            assertTrue(it.jm in 1..12)
            assertTrue(it.monthName.isNotBlank())
            assertTrue(it.jd in 1..31)
        }
    }
}
