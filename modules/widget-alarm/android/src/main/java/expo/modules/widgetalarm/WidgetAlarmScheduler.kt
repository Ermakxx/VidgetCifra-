package expo.modules.widgetalarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject

/** Schedules exact AlarmManager triggers for precomputed widget snapshots
 * (task 6.1). All times come from the JS timeline built from the schedule.
 */
object WidgetAlarmScheduler {
  const val ACTION_WIDGET_ALARM = "expo.modules.widgetalarm.ACTION_WIDGET_ALARM"
  const val EXTRA_AT = "expo.modules.widgetalarm.extra.AT"

  private const val PREFS_NAME = "myvidget.widget_alarm"
  private const val KEY_TIMELINE = "timeline"

  // expo-widgets stores snapshot props in this prefs file/key; see
  // node_modules/expo-widgets/android/.../WidgetsStorage.kt and
  // WidgetsLayoutRegistry.kt.
  private const val WIDGETS_PREFS_NAME = "expo.modules.widgets"
  private const val WIDGET_PROPS_KEY = "__expo_widgets_ScheduleWidget_props"
  private const val WIDGET_NAME = "ScheduleWidget"

  fun scheduleTimeline(context: Context, entriesJson: String) {
    val appContext = context.applicationContext
    val entries = JSONArray(entriesJson)
    val parsed = ArrayList<Pair<Long, JSONObject>>()
    for (index in 0 until entries.length()) {
      val entry = entries.optJSONObject(index) ?: continue
      if (!entry.has("at")) continue
      val at = entry.optLong("at", -1L)
      val props = entry.optJSONObject("props") ?: continue
      if (at > 0L) {
        parsed.add(at to props)
      }
    }

    cancelPendingAlarms(appContext)
    prefs(appContext).edit().putString(KEY_TIMELINE, entriesJson).commit()

    val alarmManager =
      appContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    for ((at, _) in parsed) {
      scheduleAlarm(appContext, alarmManager, at)
    }
  }

  fun cancelAlarms(context: Context) {
    cancelPendingAlarms(context.applicationContext)
  }

  fun resolveFiredTimestamp(intent: Intent?): Long? {
    if (intent == null) return null
    if (intent.hasExtra(EXTRA_AT)) {
      val value = intent.getLongExtra(EXTRA_AT, -1L)
      if (value > 0L) return value
    }
    val data = intent.data ?: return null
    return data.lastPathSegment?.toLongOrNull()
  }

  /** Writes the snapshot for the fired trigger (or the latest one not in the
   * future) into expo-widgets storage and asks the provider to refresh.
   */
  fun applyEntryForTimestamp(context: Context, firedAt: Long) {
    val appContext = context.applicationContext
    val raw = prefs(appContext).getString(KEY_TIMELINE, null) ?: return
    val entries = runCatching { JSONArray(raw) }.getOrNull() ?: return

    var chosen: JSONObject? = null
    var chosenAt = Long.MIN_VALUE
    for (index in 0 until entries.length()) {
      val entry = entries.optJSONObject(index) ?: continue
      val at = entry.optLong("at", -1L)
      val props = entry.optJSONObject("props") ?: continue
      if (at == firedAt) {
        chosen = props
        break
      }
      if (at <= firedAt && at > chosenAt) {
        chosen = props
        chosenAt = at
      }
    }
    val props = chosen ?: return

    appContext.getSharedPreferences(WIDGETS_PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(WIDGET_PROPS_KEY, props.toString())
      .commit()

    refreshWidget(appContext)
  }

  private fun scheduleAlarm(
    context: Context,
    alarmManager: AlarmManager,
    at: Long
  ) {
    val pendingIntent = pendingIntent(context, at)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      val canExact = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        alarmManager.canScheduleExactAlarms()
      } else {
        true
      }
      if (canExact) {
        alarmManager.setExactAndAllowWhileIdle(
          AlarmManager.RTC_WAKEUP,
          at,
          pendingIntent
        )
      } else {
        alarmManager.setAndAllowWhileIdle(
          AlarmManager.RTC_WAKEUP,
          at,
          pendingIntent
        )
      }
    } else {
      alarmManager.setExact(AlarmManager.RTC_WAKEUP, at, pendingIntent)
    }
  }

  private fun cancelPendingAlarms(context: Context) {
    val raw = prefs(context).getString(KEY_TIMELINE, null)
    val alarmManager =
      context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    if (raw != null) {
      runCatching { JSONArray(raw) }.getOrNull()?.let { entries ->
        for (index in 0 until entries.length()) {
          val entry = entries.optJSONObject(index) ?: continue
          val at = entry.optLong("at", -1L)
          if (at > 0L) {
            alarmManager.cancel(pendingIntent(context, at))
          }
        }
      }
    }
    prefs(context).edit().remove(KEY_TIMELINE).commit()
  }

  private fun pendingIntent(context: Context, at: Long): PendingIntent {
    val intent = Intent(context, ScheduleAlarmReceiver::class.java).apply {
      action = ACTION_WIDGET_ALARM
      data = Uri.parse("myvidget://widget-alarm/$at")
      putExtra(EXTRA_AT, at)
    }
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        PendingIntent.FLAG_IMMUTABLE
      } else {
        0
      }
    return PendingIntent.getBroadcast(context, 0, intent, flags)
  }

  private fun refreshWidget(context: Context) {
    val provider = ComponentName(
      context.packageName,
      "${context.packageName}.${WIDGET_NAME}Provider"
    )
    val appWidgetManager = AppWidgetManager.getInstance(context)
    val ids = appWidgetManager.getAppWidgetIds(provider)
    if (ids.isEmpty()) return
    val update = Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).apply {
      component = provider
      putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
    }
    context.sendBroadcast(update)
  }

  private fun prefs(context: Context) =
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
}
