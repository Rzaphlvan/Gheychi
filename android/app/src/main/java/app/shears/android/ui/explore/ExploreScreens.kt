package app.shears.android.ui.explore

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.shears.android.data.Barber
import app.shears.android.ui.designsystem.*
import app.shears.android.ui.map.BarberRow

/** 5. Barber list — all barbers with sort + filters. */
@Composable
fun BarberListScreen(
    barbers: List<Barber>, loading: Boolean = false, error: String? = null,
    onRefresh: () -> Unit = {}, onBarberClick: (Barber) -> Unit, onBack: () -> Unit,
) {
    val s = LocalStrings.current
    var sort by remember { mutableStateOf(0) }
    val sortedBarbers = when (sort) {
        0 -> barbers.sortedByDescending { it.rating }
        1 -> barbers.sortedByDescending { it.followers.length }
        else -> barbers
    }
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            Text(s.allBarbers, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
        }
        Row(Modifier.padding(horizontal = Spacing.md), horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            listOf("امتیاز", "محبوب‌ترین", "جدیدترین").forEachIndexed { i, label ->
                FilterChip(selected = sort == i, onClick = { sort = i }, label = { Text(label) })
            }
        }
        if (loading && sortedBarbers.isEmpty()) Box(Modifier.fillMaxWidth().padding(Spacing.xl), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
        else if (sortedBarbers.isEmpty()) Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            Text(error ?: "آرایشگری از سرور دریافت نشد.", color = MaterialTheme.colorScheme.onSurfaceVariant)
            OutlinedButton(onClick = onRefresh) { Text("تلاش دوباره") }
        } else LazyColumn(
            contentPadding = PaddingValues(Spacing.md),
            verticalArrangement = Arrangement.spacedBy(Spacing.sm),
        ) {
            items(sortedBarbers, key = { it.id }) { b -> BarberRow(b) { onBarberClick(b) } }
        }
    }
}

/** 6. Search — live filtering with recent + trending. */
@Composable
fun SearchScreen(
    barbers: List<Barber>, loading: Boolean = false, error: String? = null,
    onRefresh: () -> Unit = {}, onBarberClick: (Barber) -> Unit, onBack: () -> Unit,
) {
    val s = LocalStrings.current
    var query by remember { mutableStateOf("") }
    var selectedSpecialty by remember { mutableStateOf<String?>(null) }
    val specialties = listOf("همه", "فید", "ریش", "کلاسیک", "رنگ", "پاکسازی")
    val results = barbers.filter { barber ->
        val matchesQuery = query.isBlank() || barber.name.contains(query.trim(), ignoreCase = true) ||
            barber.shop.contains(query.trim(), ignoreCase = true) ||
            barber.specialties.any { it.contains(query.trim(), ignoreCase = true) }
        val matchesSpecialty = selectedSpecialty == null || selectedSpecialty == "همه" ||
            barber.specialties.any { it.contains(selectedSpecialty.orEmpty(), ignoreCase = true) }
        matchesQuery && matchesSpecialty
    }
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(Spacing.md), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onClick = onBack) { Icon(Icons.Filled.ArrowForward, null) }
            OutlinedTextField(
                value = query, onValueChange = { query = it },
                placeholder = { Text(s.searchHint) },
                singleLine = true, shape = RoundedCornerShape(Radius.pill),
                leadingIcon = { Icon(Icons.Filled.Search, null) },
                trailingIcon = {
                    if (query.isNotBlank()) IconButton(onClick = { query = "" }) {
                        Icon(Icons.Filled.Close, contentDescription = "پاک کردن جستجو")
                    }
                },
                modifier = Modifier.weight(1f),
            )
        }
        LazyRow(
            contentPadding = PaddingValues(horizontal = Spacing.md),
            horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
        ) {
            items(specialties) { specialty ->
                FilterChip(
                    selected = (selectedSpecialty == null && specialty == "همه") || selectedSpecialty == specialty,
                    onClick = { selectedSpecialty = if (specialty == "همه") null else specialty },
                    label = { Text(specialty) },
                )
            }
        }
        if (query.isBlank()) {
            Text(
                "جستجوهای پرطرفدار", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold,
                modifier = Modifier.padding(horizontal = Spacing.md),
            )
            LazyRow(
                contentPadding = PaddingValues(Spacing.md),
                horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
            ) {
                items(listOf("فید", "ریش", "رنگ مو", "پاکسازی", "تهرانپارس", "ونک")) { q ->
                    AssistChip(onClick = { query = q }, label = { Text(q) }, leadingIcon = { Icon(Icons.Filled.TrendingUp, null, Modifier.size(14.dp)) })
                }
            }
        }
        Text(
            if (query.isBlank()) "آرایشگرهای پیشنهادی" else "${results.size} نتیجه",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(horizontal = Spacing.md, vertical = Spacing.xs),
        )
        if (loading && barbers.isEmpty()) Box(Modifier.fillMaxWidth().padding(Spacing.xl), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
        else if (barbers.isEmpty()) Column(Modifier.padding(Spacing.md), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            Text(error ?: "آرایشگری از سرور دریافت نشد.", color = MaterialTheme.colorScheme.onSurfaceVariant)
            OutlinedButton(onClick = onRefresh) { Text("تلاش دوباره") }
        } else LazyColumn(
            contentPadding = PaddingValues(Spacing.md),
            verticalArrangement = Arrangement.spacedBy(Spacing.sm),
        ) {
            if (results.isEmpty()) item { EmptyState("🔎", "نتیجه‌ای پیدا نشد؛ عبارت یا دسته‌بندی دیگری را امتحان کنید.") }
            items(results, key = { it.id }) { b -> BarberRow(b) { onBarberClick(b) } }
        }
    }
}
