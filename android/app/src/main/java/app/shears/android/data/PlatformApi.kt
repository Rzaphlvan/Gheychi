package app.shears.android.data

import app.shears.android.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

/** Shared HTTP client and selected tenant context for the Gheychi API. */
object PlatformApi {
    private const val DEFAULT_ORGANIZATION_ID = "org_demo"
    private const val DEFAULT_SALON_ID = "salon_demo"
    private val client = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .build()
    private val jsonType = "application/json; charset=utf-8".toMediaType()

    @Volatile private var token: String? = null
    @Volatile var organizationId: String = DEFAULT_ORGANIZATION_ID
    @Volatile var salonId: String = DEFAULT_SALON_ID
    @Volatile var branchId: String = ""
    @Volatile var lastUser: JSONObject? = null
    @Volatile var userId: String? = null
    @Volatile var userRole: String? = null

    fun restoreSession(value: String?) { token = value }
    fun selectBranch(value: String, selectedSalonId: String = salonId) {
        branchId = value.trim()
        salonId = selectedSalonId.trim().ifBlank { DEFAULT_SALON_ID }
    }
    fun currentToken(): String? = token

    suspend fun clearSession() {
        runCatching { call("DELETE", "api/v1/auth") }
        token = null
        lastUser = null
        userId = null
        userRole = null
        organizationId = DEFAULT_ORGANIZATION_ID
        salonId = DEFAULT_SALON_ID
        branchId = ""
    }

    suspend fun login(identifier: String, password: String): JSONObject {
        // Do not let a branch saved by a previous account leak into this session.
        organizationId = DEFAULT_ORGANIZATION_ID
        salonId = DEFAULT_SALON_ID
        branchId = ""
        lastUser = null
        userId = null
        userRole = null
        val result = call(
            "POST", "api/v1/auth",
            JSONObject().put("identifier", identifier).put("password", password),
            authenticated = false,
        )
        token = result.optString("token").takeIf(String::isNotBlank)
        lastUser = result.optJSONObject("user")
        userId = lastUser?.optString("id")?.takeIf(String::isNotBlank)
        userRole = lastUser?.optString("role")?.takeIf(String::isNotBlank)
        me()
        return result
    }

    /** Restore membership context, then validate the saved branch against that salon. */
    suspend fun me(): JSONObject {
        val result = call("GET", "api/v1/auth", includeTenantContext = false)
        lastUser = result.optJSONObject("user")?.also { user ->
            userId = user.optString("id").takeIf(String::isNotBlank)
            userRole = user.optString("role").takeIf(String::isNotBlank)
        }
        val memberships = result.array("memberships")
        val membership = memberships.firstOrNull()
        membership?.optString("organizationId")?.takeIf(String::isNotBlank)?.let { organizationId = it }
        val membershipSalonId = membership?.optString("salonId")?.takeIf(String::isNotBlank)
        val membershipBranchId = membership?.optString("branchId")?.takeIf(String::isNotBlank)
        if (branchId.isBlank()) {
            membershipSalonId?.let { salonId = it }
            membershipBranchId?.let { branchId = it }
        }
        var catalog = runCatching { catalog(branchOverride = null) }.getOrNull()
        if (catalog == null || catalog.optJSONObject("shop")?.optString("organizationId") != organizationId) {
            if (membershipSalonId != null && salonId != membershipSalonId) {
                salonId = membershipSalonId
                branchId = membershipBranchId.orEmpty()
                catalog = catalog(branchOverride = null)
            } else if (catalog == null) throw IOException("اطلاعات سالن از سرور دریافت نشد؛ اتصال را بررسی کنید.")
        }
        val validBranches = catalog?.array("branches").orEmpty()
        val currentBranch = validBranches.firstOrNull { it.optString("id") == branchId }
        if (currentBranch == null) {
            val fallback = validBranches.firstOrNull { it.optBoolean("isOpen", true) } ?: validBranches.firstOrNull()
                ?: throw IOException("برای این سالن شعبه‌ای در دسترس نیست.")
            selectBranch(fallback.optString("id"), fallback.optString("salonId", salonId))
        }
        // Reload the selected branch so its services, barbers and prices are the ones displayed.
        catalog(branchOverride = branchId)
        return result
    }

    suspend fun platform(): JSONObject = call("GET", "api/v1/platform")

    /** Public catalog doubles as the branch list; unlike /platform it works for customers. */
    suspend fun branchOptions(): List<JSONObject> = catalog(branchOverride = null).array("branches")

    suspend fun catalog(branchOverride: String? = branchId.takeIf(String::isNotBlank)): JSONObject {
        val query = buildList {
            add("salonId=${encode(salonId)}")
            if (!branchOverride.isNullOrBlank()) add("branchId=${encode(branchOverride)}")
        }.joinToString("&")
        val result = call("GET", "api/v1/catalog?$query", includeBranchContext = !branchOverride.isNullOrBlank())
        val shop = result.optJSONObject("shop")
        shop?.optString("organizationId")?.takeIf(String::isNotBlank)?.let { organizationId = it }
        shop?.optString("id")?.takeIf(String::isNotBlank)?.let { currentShopName = shop.optString("name"); salonId = it }
        cachedServices = result.array("services").map { row ->
            ServiceItem(row.optString("id"), row.optString("name"), row.optString("name"), row.optInt("priceToman"), row.optInt("durationMin"))
        }
        result.optString("selectedBranchId").takeIf(String::isNotBlank)?.let { selected ->
            if (branchId.isBlank() || !branchOverride.isNullOrBlank()) branchId = selected
        }
        return result
    }

    suspend fun barbers(): List<Barber> = catalog().array("barbers").map { row -> row.toBarber() }

    suspend fun barber(barberId: String): Barber? = barbers().firstOrNull { it.id == barberId }

    suspend fun availability(date: String, barberId: String, serviceId: String): JSONObject {
        require(branchId.isNotBlank()) { "ابتدا شعبه را انتخاب کنید." }
        val query = "organizationId=${encode(organizationId)}&salonId=${encode(salonId)}&branchId=${encode(branchId)}&barberId=${encode(barberId)}&serviceId=${encode(serviceId)}&date=${encode(date)}"
        return call("GET", "api/v1/availability?$query", authenticated = token != null)
    }

    suspend fun createBooking(payload: JSONObject): JSONObject {
        require(branchId.isNotBlank()) { "ابتدا شعبه را انتخاب کنید." }
        payload.put("organizationId", organizationId).put("salonId", salonId).put("branchId", branchId)
        return call("POST", "api/v1/bookings", payload)
    }

    suspend fun bookings(date: String? = null, id: String? = null): JSONObject = call(
        "GET", "api/v1/bookings" + listOfNotNull(
            date?.let { "date=${encode(it)}" },
            id?.let { "id=${encode(it)}" },
        ).takeIf { it.isNotEmpty() }?.joinToString("&", "?").orEmpty(),
    )

    suspend fun cancelBooking(id: String): JSONObject = call("PATCH", "api/v1/bookings", JSONObject().put("id", id).put("status", "CANCELED"))

    suspend fun updateBooking(id: String, status: String, extra: JSONObject = JSONObject()): JSONObject = call(
        "PATCH", "api/v1/bookings", JSONObject().put("id", id).put("status", status).also { target ->
            extra.keys().forEach { key -> target.put(key, extra.opt(key)) }
        },
    )

    suspend fun manage(body: JSONObject): JSONObject = call("POST", "api/v1/platform", body)
    suspend fun contracts(body: JSONObject): JSONObject = call("POST", "api/v1/contracts", body)
    suspend fun finance(body: JSONObject): JSONObject = call("POST", "api/v1/finance", body)
    suspend fun schedule(body: JSONObject): JSONObject = call("POST", "api/v1/schedule", body)
    suspend fun customer(body: JSONObject): JSONObject = call("POST", "api/v1/customers", body)
    suspend fun financialSummary(): JSONObject = call("GET", "api/v1/finance?branchId=${encode(branchId)}")
    suspend fun auditSummary(): JSONObject = call("GET", "api/v1/reports?branchId=${encode(branchId)}")

    private suspend fun call(
        method: String,
        path: String,
        payload: JSONObject? = null,
        authenticated: Boolean = true,
        includeBranchContext: Boolean = true,
        includeTenantContext: Boolean = true,
    ): JSONObject = withContext(Dispatchers.IO) {
        val base = BuildConfig.API_BASE_URL.trimEnd('/') + "/"
        val request = Request.Builder().url(base + path.trimStart('/'))
            .apply { if (includeTenantContext) header("x-organization-id", organizationId).header("x-salon-id", salonId) }
            .apply { if (includeTenantContext && includeBranchContext && branchId.isNotBlank()) header("x-branch-id", branchId) }
            .apply { if (authenticated) token?.let { header("Authorization", "Bearer $it") } }
            .method(method, if (method == "GET" || method == "DELETE") null else (payload ?: JSONObject()).toString().toRequestBody(jsonType))
            .build()
        client.newCall(request).execute().use { response ->
            val text = response.body?.string().orEmpty()
            val result = if (text.isBlank()) JSONObject() else JSONObject(text)
            if (!response.isSuccessful) throw IOException(result.optString("error").ifBlank { "درخواست انجام نشد (${response.code})" })
            result
        }
    }

    private fun encode(value: String): String = URLEncoder.encode(value, Charsets.UTF_8.name())

    private fun JSONObject.toBarber(): Barber {
        val name = optString("name").ifBlank { "آرایشگر" }
        val specialty = optString("specialty").split(Regex("[,،·]")).map(String::trim).filter(String::isNotBlank)
        val services = cachedServices
        return Barber(
            id = optString("id"),
            name = name,
            shop = this@PlatformApi.currentShopName ?: "سالن قیچی",
            lat = optDouble("latitude", 35.7219),
            lng = optDouble("longitude", 51.3347),
            rating = optDouble("rating", 0.0),
            followers = "—",
            posts = 0,
            specialties = specialty,
            bio = specialty.joinToString(" · ").ifBlank { "آرایشگر این سالن" },
            avatarEmoji = "✂️",
            verified = false,
            services = services,
            stories = emptyList(),
            gallery = emptyList(),
            reels = emptyList(),
            discounts = emptyList(),
            instagram = "",
            telegram = "",
            whatsapp = "",
            hasCoordinates = has("latitude") && has("longitude") && !isNull("latitude") && !isNull("longitude"),
        )
    }

    private var currentShopName: String? = null
    private var cachedServices: List<ServiceItem> = emptyList()

    fun JSONObject.array(key: String): List<JSONObject> {
        val array: JSONArray = optJSONArray(key) ?: JSONArray()
        return (0 until array.length()).mapNotNull { array.optJSONObject(it) }
    }

}
