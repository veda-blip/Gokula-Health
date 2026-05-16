package com.gokula.health.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "cattle")
data class Cattle(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val tagId: String,
    val breed: String,
    val birthDate: String,
    val status: String = "active"
)

@Entity(tableName = "milk_logs")
data class MilkLog(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val cattleId: Long,
    val date: String,
    val morningYield: Double,
    val eveningYield: Double
)

@Entity(tableName = "vaccinations")
data class Vaccination(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val cattleId: Long,
    val name: String,
    val scheduledDate: String,
    val completedDate: String? = null
)
