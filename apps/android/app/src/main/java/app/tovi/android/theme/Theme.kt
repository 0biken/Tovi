package app.tovi.android.theme

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext

// Every surface role is set, not just the accents: Material's defaults are
// tinted purple and would show through cards, bars and dialogs otherwise.

private val DarkColorScheme =
  darkColorScheme(
    primary = Blue400,
    onPrimary = Slate900,
    primaryContainer = Blue900,
    onPrimaryContainer = Blue100,
    inversePrimary = Blue600,
    secondary = Slate400,
    onSecondary = Slate900,
    secondaryContainer = Slate700,
    onSecondaryContainer = Slate200,
    tertiary = Sky300,
    onTertiary = Sky900,
    background = Slate900,
    onBackground = Slate100,
    surface = Slate900,
    onSurface = Slate100,
    surfaceVariant = Slate700,
    onSurfaceVariant = Slate400,
    surfaceTint = Blue400,
    inverseSurface = Slate200,
    inverseOnSurface = Slate800,
    outline = Slate500,
    outlineVariant = Slate700,
    surfaceDim = Slate900,
    surfaceBright = Slate700,
    surfaceContainerLowest = Slate950,
    surfaceContainerLow = Color(0xFF131C31),
    surfaceContainer = Color(0xFF172036),
    surfaceContainerHigh = Slate800,
    surfaceContainerHighest = Color(0xFF273449),
  )

private val LightColorScheme =
  lightColorScheme(
    primary = Blue600,
    onPrimary = Color.White,
    primaryContainer = Blue100,
    onPrimaryContainer = Blue900,
    inversePrimary = Blue300,
    secondary = Slate600,
    onSecondary = Color.White,
    secondaryContainer = Slate200,
    onSecondaryContainer = Slate900,
    tertiary = Sky700,
    onTertiary = Color.White,
    background = Slate50,
    onBackground = Slate900,
    surface = Slate50,
    onSurface = Slate900,
    surfaceVariant = Slate200,
    onSurfaceVariant = Slate600,
    surfaceTint = Blue600,
    inverseSurface = Slate800,
    inverseOnSurface = Slate100,
    outline = Slate400,
    outlineVariant = Slate300,
    surfaceDim = Color(0xFFD8DEE6),
    surfaceBright = Slate50,
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Slate100,
    surfaceContainer = Color(0xFFEEF2F7),
    surfaceContainerHigh = Color(0xFFE8EDF3),
    surfaceContainerHighest = Slate200,
  )

@Composable
fun TOVITheme(
  darkTheme: Boolean = isSystemInDarkTheme(),
  // Off by default so TOVI looks like TOVI, on the phone and the computer alike
  dynamicColor: Boolean = false,
  content: @Composable () -> Unit,
) {
  val colorScheme =
    when {
      dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
        val context = LocalContext.current
        if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
      }
      darkTheme -> DarkColorScheme
      else -> LightColorScheme
    }

  MaterialTheme(colorScheme = colorScheme, typography = Typography, content = content)
}
