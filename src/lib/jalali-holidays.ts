/**
 * Official Iranian holidays for the Persian calendar picker.
 *
 * Solar holidays have a fixed Jalali date.
 * Lunar holidays move every year, so we read the Hijri date of each day
 * with Intl (Umm al-Qura calendar) and match month/day pairs.
 *
 * Note: the Umm al-Qura calendar can differ by one day from the official
 * Iranian announcement. The server still checks its own holiday table.
 */

export const JALALI_MONTHS = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
];

/** Fixed solar holidays, keyed by "month-day" in the Jalali calendar. */
const SOLAR_HOLIDAYS: Record<string, string> = {
  "1-1": "نوروز",
  "1-2": "نوروز",
  "1-3": "نوروز",
  "1-4": "نوروز",
  "1-12": "روز جمهوری اسلامی",
  "1-13": "روز طبیعت",
  "3-14": "رحلت امام خمینی",
  "3-15": "قیام ۱۵ خرداد",
  "11-22": "پیروزی انقلاب اسلامی",
  "12-29": "ملی شدن صنعت نفت"
};

/** Lunar holidays, keyed by "month-day" in the Hijri calendar. */
const LUNAR_HOLIDAYS: Record<string, string> = {
  "1-9": "تاسوعای حسینی",
  "1-10": "عاشورای حسینی",
  "2-20": "اربعین حسینی",
  "2-28": "رحلت پیامبر",
  "2-30": "شهادت امام رضا",
  "3-8": "شهادت امام حسن عسکری",
  "3-17": "میلاد پیامبر",
  "6-3": "شهادت حضرت فاطمه",
  "7-13": "ولادت امام علی",
  "7-27": "مبعث پیامبر",
  "8-15": "ولادت امام مهدی",
  "9-21": "شهادت امام علی",
  "10-1": "عید فطر",
  "10-2": "عید فطر",
  "10-25": "شهادت امام صادق",
  "12-10": "عید قربان",
  "12-18": "عید غدیر"
};

const persianFormatter = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", {
  timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric"
});
const hijriFormatter = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
  timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric"
});

function calendarParts(formatter: Intl.DateTimeFormat, date: Date) {
  const values = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
  return { year: Number(values.year), month: Number(values.month), day: Number(values.day) };
}

function toDate(iso: string) {
  return new Date(`${iso.slice(0, 10)}T12:00:00Z`);
}

/** Holiday name for an ISO date (yyyy-mm-dd), or null. */
export function holidayFor(iso: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = toDate(iso);
  const jalali = calendarParts(persianFormatter, date);
  const solar = SOLAR_HOLIDAYS[`${jalali.month}-${jalali.day}`];
  if (solar) return solar;
  const hijri = calendarParts(hijriFormatter, date);
  return LUNAR_HOLIDAYS[`${hijri.month}-${hijri.day}`] || null;
}

export function isHoliday(iso: string): boolean {
  return holidayFor(iso) !== null;
}

/** Friday is the weekly day off in Iran. */
export function isWeekend(iso: string): boolean {
  return toDate(iso).getUTCDay() === 5;
}

/** All holidays of one Jalali month, for lists and tests. */
export function holidaysOfMonth(year: number, month: number): Array<{ iso: string; title: string }> {
  const first = firstDayOfJalaliMonth(year, month);
  const result: Array<{ iso: string; title: string }> = [];
  for (let index = 0; index < 31; index++) {
    const date = new Date(first);
    date.setUTCDate(first.getUTCDate() + index);
    const parts = calendarParts(persianFormatter, date);
    if (parts.year !== year || parts.month !== month) break;
    const iso = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
    const title = holidayFor(iso);
    if (title) result.push({ iso, title });
  }
  return result;
}

/** First Gregorian day of a Jalali month. */
export function firstDayOfJalaliMonth(year: number, month: number): Date {
  const cursor = new Date(Date.UTC(year + 621, 2, 20, 12));
  for (let index = 0; index < 400; index++) {
    const parts = calendarParts(persianFormatter, cursor);
    if (parts.year === year && parts.month === month) {
      const day = new Date(cursor);
      while (calendarParts(persianFormatter, day).day > 1) day.setUTCDate(day.getUTCDate() - 1);
      return day;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return cursor;
}

export function jalaliPartsOf(iso: string) {
  return calendarParts(persianFormatter, toDate(iso));
}
