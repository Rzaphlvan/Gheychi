package ir.tiyma.app.data

// ─────────────────────────────────────────────────────────────
//  Domain model — Tiyma platform (roles, barbers, social, booking)
// ─────────────────────────────────────────────────────────────

enum class Role { CLIENT, BARBER, ADMIN }

data class ServiceItem(
    val id: String, val nameFa: String, val nameEn: String,
    val priceToman: Int, val durationMin: Int,
)

data class StoryItem(val id: String, val title: String, val emoji: String, val seen: Boolean = false, val photoUrl: String = "")

data class GalleryItem(val id: String, val emoji: String, val caption: String, val likes: Int, val photoUrl: String = "")

data class ReelItem(
    val id: String,
    val emoji: String,
    val views: String,
    val caption: String,
    val coverUrl: String = "",
    val videoUrl: String = "",
)

data class Discount(val code: String, val percent: Int, val label: String)

data class Barber(
    val id: String, val name: String, val shop: String,
    val lat: Double, val lng: Double,
    val rating: Double, val followers: String, val posts: Int,
    val specialties: List<String>, val bio: String,
    val avatarEmoji: String, val verified: Boolean = true,
    val services: List<ServiceItem>, val stories: List<StoryItem>,
    val gallery: List<GalleryItem>, val reels: List<ReelItem>,
    val discounts: List<Discount>,
    val instagram: String, val telegram: String, val whatsapp: String,
    val avatarUrl: String = "",
    val hasCoordinates: Boolean = true,
)

data class BookingRecord(
    val id: String, val code: String, val barberName: String, val serviceName: String,
    val date: String, val time: String, val priceToman: Int,
    val status: Status, val payment: String, val customerName: String = "مشتری", val statusCode: String = "",
) { enum class Status { UPCOMING, DONE, CANCELLED } }

object MockData {

    val services = listOf(
        ServiceItem("s1", "اصلاح مو (کلاسیک)", "Classic haircut", 171_000, 30),
        ServiceItem("s2", "اصلاح ریش", "Beard trim", 126_000, 20),
        ServiceItem("s3", "خط‌گیری", "Line-up", 90_000, 15),
        ServiceItem("s4", "رنگ مو", "Hair color", 480_000, 60),
        ServiceItem("s5", "پاکسازی پوست", "Skin cleanup", 350_000, 45),
        ServiceItem("s6", "بافت مو", "Hair braiding", 260_000, 40),
    )

    private fun stories(vararg seen: Boolean) = listOf(
        StoryItem("st1", "جدید", "💈", seen.getOrElse(0) { false }, "https://picsum.photos/seed/story1/600/900"),
        StoryItem("st2", "پشت صحنه", "✂️", seen.getOrElse(1) { true }, "https://picsum.photos/seed/story2/600/900"),
        StoryItem("st3", "تخفیف", "🎉", seen.getOrElse(2) { true }, "https://picsum.photos/seed/story3/600/900"),
    )

    private fun gallery() = listOf(
        GalleryItem("g1", "💇‍♂️", "فید کلاسیک", 342, "https://picsum.photos/seed/g1/600/600"),
        GalleryItem("g2", "🪮", "پومپادور", 210, "https://picsum.photos/seed/g2/600/600"),
        GalleryItem("g3", "🧔", "ریش مرتب", 189, "https://picsum.photos/seed/g3/600/600"),
        GalleryItem("g4", "✂️", "تکسچر", 405, "https://picsum.photos/seed/g4/600/600"),
        GalleryItem("g5", "🎨", "رنگ خاکستری", 276, "https://picsum.photos/seed/g5/600/600"),
        GalleryItem("g6", "💈", "خط‌گیری تمیز", 512, "https://picsum.photos/seed/g6/600/600"),
    )

    private fun reels() = listOf(
        ReelItem("r1", "🎬", "12k", "تبدیل فوق‌العاده", "https://picsum.photos/seed/reel1/720/1280", "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4"),
        ReelItem("r2", "⚡", "8.4k", "فید در ۳۰ ثانیه", "https://picsum.photos/seed/reel2/720/1280", "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4"),
        ReelItem("r3", "🔥", "21k", "ترند این هفته", "https://picsum.photos/seed/reel3/720/1280", "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4"),
        ReelItem("r4", "👀", "5.1k", "قبل و بعد", "https://picsum.photos/seed/reel4/720/1280", "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4"),
    )

    val barbers = listOf(
        Barber(
            "b1", "رضا محمدی", "سالن تایما", 35.7219, 51.3347, 4.9, "12.4k", 218,
            listOf("فید", "پومپادور", "ریش"), "۱۲ سال تجربه در اصلاح مردانه. بهترین فید تهران.",
            "👨🏻", true, services, stories(), gallery(), reels(),
            listOf(Discount("TIYMA20", 20, "اولین رزرو"), Discount("FRI10", 10, "جمعه‌ها")),
            "@reza.tiyma", "@reza_tiyma", "+989121234567", avatarUrl = "https://i.pravatar.cc/300?img=12",
        ),
        Barber(
            "b2", "کریم رستمی", "باربرشاپ ونک", 35.7575, 51.4100, 4.7, "8.9k", 156,
            listOf("کلاسیک", "اصلاح بچه"), "اصلاح کلاسیک با قیچی و تیغ. فضای سنتی.",
            "🧑🏻", true, services, stories(true), gallery(), reels(),
            listOf(Discount("KARIM15", 15, "شنبه‌ها")),
            "@karim.barber", "@karim_barber", "+989127654321", avatarUrl = "https://i.pravatar.cc/300?img=33",
        ),
        Barber(
            "b3", "مهدی اکبری", "فید لب", 35.6944, 51.3716, 4.8, "21k", 390,
            listOf("فید", "تتو مو", "خط‌گیری"), "تخصّصی فید و طراحی مو. مسابقات کشوری.",
            "👨🏽", true, services, stories(), gallery(), reels(),
            listOf(Discount("FADE25", 25, "تولد")),
            "@mehdi.fade", "@mehdi_fade", "+989351112233", avatarUrl = "https://i.pravatar.cc/300?img=51",
        ),
        Barber(
            "b4", "علی نصیری", "استایل‌هاوس", 35.7418, 51.3650, 4.6, "5.2k", 98,
            listOf("رنگ", "استایلینگ"), "رنگ و استایلینگ تخصصی. نماینده برندهای اروپایی.",
            "🧑🏼", true, services, stories(true, true), gallery(), reels(),
            emptyList(),
            "@ali.style", "@ali_style", "+989198887766", avatarUrl = "https://i.pravatar.cc/300?img=14",
        ),
        Barber(
            "b5", "رضا کاظمی", "سالن آریا", 35.7069, 51.3520, 4.5, "3.1k", 64,
            listOf("اصلاح سنتی", "ریش"), "اصلاح سنتی با تیغ داغ و حوله.",
            "🧔🏻", false, services, stories(true, true, true), gallery(), reels(),
            listOf(Discount("ARIA5", 5, "همیشگی")),
            "@reza.classic", "@reza_classic", "+989012223344", avatarUrl = "https://i.pravatar.cc/300?img=68",
        ),
        Barber(
            "b6", "سامان ضیایی", "گروم استودیو", 35.7750, 51.3000, 4.8, "15k", 275,
            listOf("گرومینگ", "پاکسازی"), "گرومینگ کامل مردانه + مراقبت پوست.",
            "👨🏻‍🦱", true, services, stories(), gallery(), reels(),
            listOf(Discount("GROOM30", 30, "پکیج کامل")),
            "@saman.groom", "@saman_groom", "+989123334455", avatarUrl = "https://i.pravatar.cc/300?img=8",
        ),
    )

    val myBookings = listOf(
        BookingRecord("bk1", "GH-2041", "رضا محمدی", "اصلاح مو (کلاسیک)", "۱۴۰۴/۰۹/۰۸", "۱۰:۳۰", 171_000, BookingRecord.Status.UPCOMING, "آنلاین"),
        BookingRecord("bk2", "GH-2039", "مهدی اکبری", "خط‌گیری", "۱۴۰۴/۰۹/۰۵", "۱۸:۰۰", 90_000, BookingRecord.Status.DONE, "نقدی"),
        BookingRecord("bk3", "GH-2035", "کریم رستمی", "اصلاح ریش", "۱۴۰۴/۰۸/۲۹", "۱۲:۱۵", 126_000, BookingRecord.Status.CANCELLED, "کارت به کارت"),
    )

    val timeSlots = listOf("۰۹:۰۰", "۰۹:۳۰", "۱۰:۰۰", "۱۰:۳۰", "۱۱:۰۰", "۱۱:۳۰", "۱۲:۰۰", "۱۶:۰۰", "۱۶:۳۰", "۱۷:۰۰", "۱۷:۳۰", "۱۸:۰۰")

    fun barberById(id: String): Barber = barbers.firstOrNull { it.id == id } ?: barbers.first()
}
