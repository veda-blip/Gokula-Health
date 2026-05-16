package com.gokula.health.data

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Dao
interface CattleDao {
    @Query("SELECT * FROM cattle")
    fun getAllCattle(): Flow<List<Cattle>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertCattle(cattle: Cattle)

    @Query("SELECT * FROM milk_logs WHERE cattleId = :cattleId")
    fun getMilkLogsForCattle(cattleId: Long): Flow<List<MilkLog>>

    @Query("SELECT * FROM milk_logs")
    fun getAllMilkLogs(): Flow<List<MilkLog>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMilkLog(log: MilkLog)

    @Query("SELECT * FROM vaccinations WHERE completedDate IS NULL")
    fun getPendingVaccinations(): Flow<List<Vaccination>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertVaccination(vax: Vaccination)
    
    @Update
    suspend fun updateVaccination(vax: Vaccination)
}

@Database(entities = [Cattle::class, MilkLog::class, Vaccination::class], version = 1)
abstract class AppDatabase : RoomDatabase() {
    abstract fun cattleDao(): CattleDao
}
