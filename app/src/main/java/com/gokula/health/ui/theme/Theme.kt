package com.gokula.health.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val EmeraldGreen = Color(0xFF2A5C43)
val GoldAccent = Color(0xFFFFD700)

private val DarkColorScheme = darkColorScheme(
    primary = EmeraldGreen,
    secondary = GoldAccent,
    tertiary = Color.Gray
)

private val LightColorScheme = lightColorScheme(
    primary = EmeraldGreen,
    secondary = GoldAccent,
    tertiary = Color.Gray
)

@Composable
fun GokulaTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme
    MaterialTheme(
        colorScheme = colorScheme,
        content = content
    )
}
