package com.gokula.health.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.github.mikephil.charting.charts.LineChart
import com.github.mikephil.charting.components.XAxis
import com.github.mikephil.charting.data.Entry
import com.github.mikephil.charting.data.LineData
import com.github.mikephil.charting.data.LineDataSet
import com.gokula.health.data.Cattle
import com.gokula.health.data.CattleDao
import com.gokula.health.data.MilkLog
import com.gokula.health.data.Vaccination
import kotlinx.coroutines.launch
import java.time.LocalDate

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GokulaApp(dao: CattleDao) {
    var currentScreen by remember { mutableStateOf("dashboard") }
    var selectedCattleForDetail by remember { mutableStateOf<Cattle?>(null) }
    
    var showAddCattleDialog by remember { mutableStateOf(false) }
    var showAddMilkDialog by remember { mutableStateOf<Cattle?>(null) }
    var showAddVaxDialog by remember { mutableStateOf(false) }
    
    val cattleList by dao.getAllCattle().collectAsState(initial = emptyList())
    val vaxList by dao.getPendingVaccinations().collectAsState(initial = emptyList())
    val scope = rememberCoroutineScope()

    Scaffold(
        topBar = {
            TopAppBar(
                title = { 
                    Text(
                        if (selectedCattleForDetail != null) selectedCattleForDetail!!.name 
                        else "Gokula Health"
                    ) 
                },
                navigationIcon = {
                    if (selectedCattleForDetail != null) {
                        IconButton(onClick = { selectedCattleForDetail = null }) {
                            Icon(Icons.Default.ArrowBack, "Back")
                        }
                    }
                }
            )
        },
        bottomBar = {
            if (selectedCattleForDetail == null) {
                NavigationBar {
                    NavigationBarItem(
                        selected = currentScreen == "dashboard",
                        onClick = { currentScreen = "dashboard" },
                        icon = { Icon(Icons.Default.Home, "Dashboard") },
                        label = { Text("Home") }
                    )
                    NavigationBarItem(
                        selected = currentScreen == "cattle",
                        onClick = { currentScreen = "cattle" },
                        icon = { Icon(Icons.Default.List, "Cattle") },
                        label = { Text("Cattle") }
                    )
                    NavigationBarItem(
                        selected = currentScreen == "health",
                        onClick = { currentScreen = "health" },
                        icon = { Icon(Icons.Default.Notifications, "Health") },
                        label = { Text("Health") }
                    )
                }
            }
        },
        floatingActionButton = {
            if (selectedCattleForDetail == null) {
                if (currentScreen == "cattle") {
                    FloatingActionButton(onClick = { showAddCattleDialog = true }) {
                        Icon(Icons.Default.Add, "Add Cattle")
                    }
                } else if (currentScreen == "health") {
                    FloatingActionButton(onClick = { showAddVaxDialog = true }) {
                        Icon(Icons.Default.Email, "Add Vax")
                    }
                }
            }
        }
    ) { padding ->
        Column(modifier = Modifier.padding(padding).fillMaxSize()) {
            if (selectedCattleForDetail != null) {
                CattleDetailScreen(selectedCattleForDetail!!, dao, onLogMilk = { showAddMilkDialog = it })
            } else {
                when (currentScreen) {
                    "dashboard" -> DashboardScreen(cattleList, vaxList, dao)
                    "cattle" -> CattleListScreen(cattleList, onLogMilk = { showAddMilkDialog = it }, onSelect = { selectedCattleForDetail = it })
                    "health" -> HealthScreen(vaxList, cattleList, onComplete = { 
                        scope.launch { dao.updateVaccination(it.copy(completedDate = LocalDate.now().toString())) }
                    })
                }
            }
        }

        if (showAddCattleDialog) {
            AddCattleDialog(
                onDismiss = { showAddCattleDialog = false },
                onConfirm = { name, tag, breed ->
                    scope.launch {
                        dao.insertCattle(Cattle(name = name, tagId = tag, breed = breed, birthDate = LocalDate.now().toString()))
                    }
                    showAddCattleDialog = false
                }
            )
        }

        showAddMilkDialog?.let { cow ->
            AddMilkDialog(
                cow = cow,
                onDismiss = { showAddMilkDialog = null },
                onConfirm = { morning, evening ->
                    scope.launch {
                        dao.insertMilkLog(MilkLog(
                            cattleId = cow.id,
                            date = LocalDate.now().toString(),
                            morningYield = morning,
                            eveningYield = evening
                        ))
                    }
                    showAddMilkDialog = null
                }
            )
        }

        if (showAddVaxDialog) {
            AddVaxDialog(
                cattleList = cattleList,
                onDismiss = { showAddVaxDialog = false },
                onConfirm = { cowId, name, date ->
                    scope.launch {
                        dao.insertVaccination(Vaccination(cattleId = cowId, name = name, scheduledDate = date))
                    }
                    showAddVaxDialog = false
                }
            )
        }
    }
}

@Composable
fun DashboardScreen(cattle: List<Cattle>, vax: List<Vaccination>, dao: CattleDao) {
    val allMilkLogs by dao.getAllMilkLogs().collectAsState(initial = emptyList())
    
    // Group logs by date to get daily farm total
    val dailyTotals = allMilkLogs
        .groupBy { it.date }
        .map { (date, logs) ->
            date to logs.sumOf { it.morningYield + it.eveningYield }
        }
        .sortedBy { it.first }
        .takeLast(7)

    LazyColumn(modifier = Modifier.padding(16.dp).fillMaxSize()) {
        item {
            Text("Welcome, Farmer", style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
            Spacer(modifier = Modifier.height(16.dp))
        }
        
        item {
            Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("Farm Overview", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Total Cows: ${cattle.size}")
                        Text("Vaccinations Due: ${vax.size}")
                    }
                }
            }
            Spacer(modifier = Modifier.height(24.dp))
        }

        item {
            Text("Total Yield (Last 7 Days)", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Spacer(modifier = Modifier.height(8.dp))
            Card(modifier = Modifier.fillMaxWidth().height(200.dp)) {
                if (dailyTotals.isNotEmpty()) {
                    // Reusing YieldGraph data structure for farm total
                    val logsForGraph = dailyTotals.mapIndexed { index, (date, total) ->
                        MilkLog(id = 0, cattleId = 0, date = date, morningYield = total, eveningYield = 0.0)
                    }
                    YieldGraph(logsForGraph)
                } else {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text("No yield data yet. Start logging from Cattle page.", style = MaterialTheme.typography.bodySmall, color = Color.Gray)
                    }
                }
            }
            Spacer(modifier = Modifier.height(24.dp))
        }

        item {
            Text("Critical Health Alerts", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Spacer(modifier = Modifier.height(8.dp))
        }
        
        if (vax.isEmpty()) {
            item {
                Text("No critical alerts. All cattle healthy!", style = MaterialTheme.typography.bodyMedium, color = Color.Gray, modifier = Modifier.padding(vertical = 16.dp))
            }
        }
        
        items(vax.take(5)) { item ->
            Card(modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
                Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.Warning, null, tint = MaterialTheme.colorScheme.error)
                    Spacer(modifier = Modifier.width(12.dp))
                    Column {
                        Text(item.name, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Bold)
                        Text("Scheduled: ${item.scheduledDate}", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }
}

@Composable
fun CattleListScreen(cattle: List<Cattle>, onLogMilk: (Cattle) -> Unit, onSelect: (Cattle) -> Unit) {
    Column(Modifier.fillMaxSize()) {
        Text("Your Cows", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.padding(16.dp), fontWeight = FontWeight.Bold)
        LazyColumn(modifier = Modifier.fillMaxSize()) {
            items(cattle) { cow ->
                ListItem(
                    modifier = Modifier.clickable { onSelect(cow) },
                    headlineContent = { Text(cow.name, fontWeight = FontWeight.Bold) },
                    supportingContent = { Text("${cow.breed} • ${cow.tagId}") },
                    leadingContent = { 
                        Surface(color = MaterialTheme.colorScheme.secondaryContainer, shape = CircleShape) {
                            Icon(Icons.Default.AccountCircle, null, Modifier.padding(8.dp).size(24.dp))
                        }
                    },
                    trailingContent = {
                        Row {
                            IconButton(onClick = { onLogMilk(cow) }) {
                                Icon(Icons.Default.Edit, contentDescription = "Quick Milk Log", tint = MaterialTheme.colorScheme.primary)
                            }
                            IconButton(onClick = { onSelect(cow) }) {
                                Icon(Icons.Default.Info, contentDescription = "View Details & Graph", tint = MaterialTheme.colorScheme.secondary)
                            }
                        }
                    }
                )
                HorizontalDivider(Modifier.padding(horizontal = 16.dp))
            }
        }
    }
}

@Composable
fun CattleDetailScreen(cow: Cattle, dao: CattleDao, onLogMilk: (Cattle) -> Unit) {
    val milkLogs by dao.getMilkLogsForCattle(cow.id).collectAsState(initial = emptyList())
    
    val sortedLogs = milkLogs.sortedBy { it.date }.takeLast(14)
    val isDropping = if (sortedLogs.size >= 2) {
        val last = sortedLogs.last().morningYield + sortedLogs.last().eveningYield
        val prev = sortedLogs[sortedLogs.size - 2].morningYield + sortedLogs[sortedLogs.size - 2].eveningYield
        last < prev * 0.9 // 10% drop threshold
    } else false

    LazyColumn(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        item {
            Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = if (isDropping) MaterialTheme.colorScheme.errorContainer else MaterialTheme.colorScheme.surfaceVariant)) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        if (isDropping) Icons.Default.Warning else Icons.Default.Info, 
                        null, 
                        tint = if (isDropping) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.primary
                    )
                    Spacer(Modifier.width(12.dp))
                    Column {
                        Text("Yield Analysis", style = MaterialTheme.typography.labelLarge)
                        Text(
                            if (isDropping) "ALERT: Potential yield drop!" else "Yield is looking good",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
            Spacer(Modifier.height(24.dp))
        }

        item {
            Text("Production Trend", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(8.dp))
            Card(modifier = Modifier.fillMaxWidth().height(250.dp)) {
                if (sortedLogs.isNotEmpty()) {
                    YieldGraph(sortedLogs)
                } else {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text("Add milk yield entries to see trends", color = Color.Gray)
                    }
                }
            }
            Spacer(Modifier.height(24.dp))
        }

        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Animal Details", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                TextButton(onClick = { onLogMilk(cow) }) {
                    Icon(Icons.Default.Add, null)
                    Text("Add Yield")
                }
            }
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp)) {
                    DetailRow("Ear Tag", cow.tagId)
                    DetailRow("Breed", cow.breed)
                    DetailRow("Registration", cow.birthDate)
                    DetailRow("Status", cow.status)
                }
            }
        }
    }
}

@Composable
fun YieldGraph(logs: List<MilkLog>) {
    val primaryColor = MaterialTheme.colorScheme.primary.toArgb()
    
    AndroidView(
        modifier = Modifier.fillMaxSize().padding(8.dp),
        factory = { context ->
            LineChart(context).apply {
                description.isEnabled = false
                legend.isEnabled = true
                setTouchEnabled(true)
                setScaleEnabled(true)
                xAxis.position = XAxis.XAxisPosition.BOTTOM
                xAxis.setDrawGridLines(false)
                axisRight.isEnabled = false
                axisLeft.setDrawGridLines(true)
                setNoDataText("Insufficient data to draw chart")
            }
        },
        update = { chart ->
            val entries = logs.mapIndexed { index, log ->
                Entry(index.toFloat(), (log.morningYield + log.eveningYield).toFloat())
            }

            val dataSet = LineDataSet(entries, "Liters per Day").apply {
                color = primaryColor
                setCircleColor(primaryColor)
                lineWidth = 3f
                circleRadius = 5f
                setDrawCircleHole(true)
                valueTextSize = 10f
                mode = LineDataSet.Mode.CUBIC_BEZIER
                setDrawFilled(true)
                fillColor = primaryColor
                fillAlpha = 50
            }

            chart.data = LineData(dataSet)
            chart.invalidate()
        }
    )
}

@Composable
fun DetailRow(label: String, value: String) {
    Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = Color.Gray)
        Text(value, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Bold)
    }
}

@Composable
fun HealthScreen(vax: List<Vaccination>, cattle: List<Cattle>, onComplete: (Vaccination) -> Unit) {
    LazyColumn(modifier = Modifier.fillMaxSize()) {
        item {
            Text("Upcoming Treatments", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.padding(16.dp), fontWeight = FontWeight.Bold)
        }
        if (vax.isEmpty()) {
            item {
                Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                    Text("No pending vaccinations", color = Color.Gray)
                }
            }
        }
        items(vax) { item ->
            val cowName = cattle.find { it.id == item.cattleId }?.name ?: "Unknown"
            ListItem(
                headlineContent = { Text(item.name, fontWeight = FontWeight.Bold) },
                supportingContent = { Text("Cow: $cowName • Due: ${item.scheduledDate}") },
                leadingContent = { 
                    Surface(color = MaterialTheme.colorScheme.errorContainer, shape = MaterialTheme.shapes.small) {
                        Icon(Icons.Default.Warning, null, Modifier.padding(8.dp), tint = MaterialTheme.colorScheme.error)
                    }
                },
                trailingContent = {
                    Button(onClick = { onComplete(item) }) {
                        Text("Complete")
                    }
                }
            )
            HorizontalDivider()
        }
    }
}

@Composable
fun AddCattleDialog(onDismiss: () -> Unit, onConfirm: (String, String, String) -> Unit) {
    var name by remember { mutableStateOf("") }
    var tag by remember { mutableStateOf("") }
    var breed by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Register New Livestock", fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Cattle Name") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = tag, onValueChange = { tag = it }, label = { Text("Ear Tag ID") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = breed, onValueChange = { breed = it }, label = { Text("Breed (e.g. Gir, Murrah)") }, modifier = Modifier.fillMaxWidth())
            }
        },
        confirmButton = {
            Button(onClick = { onConfirm(name, tag, breed) }, enabled = name.isNotBlank() && tag.isNotBlank()) {
                Text("Register")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

@OptIn(ExperimentalLayoutApi::class, ExperimentalMaterial3Api::class)
@Composable
fun AddVaxDialog(cattleList: List<Cattle>, onDismiss: () -> Unit, onConfirm: (Long, String, String) -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    var selectedCow by remember { mutableStateOf<Cattle?>(null) }
    var vaxName by remember { mutableStateOf("") }
    var date by remember { mutableStateOf(LocalDate.now().toString()) }

    val presets = listOf("FMD (Foot & Mouth)", "Anthrax", "Brucellosis", "Black Quarter")

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("New Health Record", fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                // Fixed selection using ExposedDropdownMenuBox
                ExposedDropdownMenuBox(
                    expanded = expanded,
                    onExpandedChange = { expanded = !expanded },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    OutlinedTextField(
                        value = selectedCow?.name ?: "",
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Target Cattle") },
                        placeholder = { Text("Select animal...") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = expanded) },
                        colors = ExposedDropdownMenuDefaults.outlinedTextFieldColors(),
                        modifier = Modifier.menuAnchor().fillMaxWidth()
                    )

                    ExposedDropdownMenu(
                        expanded = expanded,
                        onDismissRequest = { expanded = false }
                    ) {
                        cattleList.forEach { cow ->
                            DropdownMenuItem(
                                text = { Text("${cow.name} (${cow.tagId})") },
                                onClick = {
                                    selectedCow = cow
                                    expanded = false
                                },
                                contentPadding = ExposedDropdownMenuDefaults.ItemContentPadding
                            )
                        }
                    }
                }
                
                OutlinedTextField(
                    value = vaxName, 
                    onValueChange = { vaxName = it }, 
                    label = { Text("Vaccine / Treatment Name") }, 
                    modifier = Modifier.fillMaxWidth()
                )
                
                Text("Common Presets:", style = MaterialTheme.typography.labelMedium)
                FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    presets.forEach { preset ->
                        FilterChip(
                            selected = vaxName == preset,
                            onClick = { vaxName = preset },
                            label = { Text(preset, style = MaterialTheme.typography.labelSmall) }
                        )
                    }
                }
                
                OutlinedTextField(
                    value = date, 
                    onValueChange = { date = it }, 
                    placeholder = { Text("YYYY-MM-DD") },
                    label = { Text("Scheduled Date") }, 
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(onClick = { selectedCow?.let { onConfirm(it.id, vaxName, date) } }, enabled = selectedCow != null && vaxName.isNotBlank()) {
                Text("Schedule")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

@Composable
fun AddMilkDialog(cow: Cattle, onDismiss: () -> Unit, onConfirm: (Double, Double) -> Unit) {
    var morning by remember { mutableStateOf("") }
    var evening by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Log Yield for ${cow.name}", fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = morning, 
                    onValueChange = { morning = it }, 
                    label = { Text("Morning Yield (L)") },
                    modifier = Modifier.fillMaxWidth(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal)
                )
                OutlinedTextField(
                    value = evening, 
                    onValueChange = { evening = it }, 
                    label = { Text("Evening Yield (L)") },
                    modifier = Modifier.fillMaxWidth(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal)
                )
            }
        },
        confirmButton = {
            Button(onClick = { 
                val m = morning.toDoubleOrNull() ?: 0.0
                val e = evening.toDoubleOrNull() ?: 0.0
                onConfirm(m, e) 
            }) {
                Text("Save")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

