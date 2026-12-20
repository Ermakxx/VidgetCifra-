package expo.modules.widgetalarm

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings

/** Battery-optimization helpers used to keep exact AlarmManager triggers
 * reliable on aggressive Android skins (Realme/ColorOS, etc.).
 */
object BatteryOptimization {
  fun isIgnoringBatteryOptimizations(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
      return true
    }
    val powerManager =
      context.getSystemService(Context.POWER_SERVICE) as? PowerManager
        ?: return false
    return powerManager.isIgnoringBatteryOptimizations(context.packageName)
  }

  fun requestIgnoreBatteryOptimizations(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
      return true
    }
    if (isIgnoringBatteryOptimizations(context)) {
      return true
    }
    val appContext = context.applicationContext
    val directIntent = Intent(
      Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS
    ).apply {
      data = Uri.parse("package:${appContext.packageName}")
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    return try {
      appContext.startActivity(directIntent)
      true
    } catch (_: ActivityNotFoundException) {
      openBatterySettings(appContext)
    } catch (_: SecurityException) {
      openBatterySettings(appContext)
    }
  }

  private fun openBatterySettings(context: Context): Boolean {
    val fallbackIntent = Intent(
      Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS
    ).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    return try {
      context.startActivity(fallbackIntent)
      true
    } catch (_: ActivityNotFoundException) {
      false
    } catch (_: SecurityException) {
      false
    }
  }
}
