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
  private const val MAX_ALARMS = 180

  // expo-widgets stores snapshot props in this prefs file/key; see
  // node_modules/expo-widgets/android/.../WidgetsStorage.kt and
  // WidgetsLayoutRegistry.kt.
  private const val WIDGETS_PREFS_NAME = "expo.modules.widgets"
  private const val WIDGET_PROPS_KEY = "__expo_widgets_ScheduleWidget_props"
  private const val WIDGET_NAME = "ScheduleWidget"

  fun scheduleTimeline(context: Context, entriesJson: String) {
    val appContext = context.applicationContext
    val entries = JSONArray(entriesJson)
    // Deduplicate by trigger timestamp (last snapshot wins) and cap the
    // number of exact alarms to stay within Android's per-app alarm budget.
    val byTimestamp = LinkedHashMap<Long, JSONObject>()
    for (index in 0 until entries.length()) {
      val entry = entries.optJSONObject(index) ?: continue
      if (!entry.has("at")) continue
      val at = entry.optLong("at", -1L)
      val props = entry.optJSONObject("props") ?: continue
      if (at > 0L) {
        byTimestamp[at] = props
      }
    }
    val parsed = byTimestamp.entries
      .sortedBy { it.key }
      .take(MAX_ALARMS)
      .map { it.key to it.value }

    val normalized = JSONArray()
    for ((at, props) in parsed) {
      normalized.put(
        JSONObject()
          .put("at", at)
          .put("props", props)
      )
    }

    cancelPendingAlarms(appContext)
    prefs(appContext).edit()
      .putString(KEY_TIMELINE, normalized.toString())
      .commit()

    val alarmManager =
      appContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    for ((at, _) in parsed) {
      scheduleAlarm(appContext, alarmManager, at)
    }
  }

  /** Re-registers future alarms from the persisted timeline after boot. */
  fun restoreAlarms(context: Context) {
    val appContext = context.applicationContext
    val raw = prefs(appContext).getString(KEY_TIMELINE, null) ?: return
    val entries = runCatching { JSONArray(raw) }.getOrNull() ?: return
    val alarmManager =
      appContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val now = System.currentTimeMillis()
    var hasPastEntries = false
    for (index in 0 until entries.length()) {
      val entry = entries.optJSONObject(index) ?: continue
      val at = entry.optLong("at", -1L)
      if (at <= 0L) continue
      if (at > now) {
        scheduleAlarm(appContext, alarmManager, at)
      } else {
        hasPastEntries = true
      }
    }
    if (hasPastEntries) {
      applyEntryForTimestamp(appContext, now)
    }
  }

  fun cancelAlarms(context: Context) {
    cancelPendingAlarms(context.applicationContext)
  }

  /** Re-registers the nearest future triggers from the persisted timeline.
   * Called after every fired alarm so the rolling window stays populated.
   */
  fun scheduleUpcoming(context: Context) {
    val appContext = context.applicationContext
    val raw = prefs(appContext).getString(KEY_TIMELINE, null) ?: return
    val entries = runCatching { JSONArray(raw) }.getOrNull() ?: return
    val alarmManager =
      appContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val now = System.currentTimeMillis()
    var scheduled = 0
    for (index in 0 until entries.length()) {
      val entry = entries.optJSONObject(index) ?: continue
      val at = entry.optLong("at", -1L)
      if (at <= now) continue
      scheduleAlarm(appContext, alarmManager, at)
      scheduled += 1
      if (scheduled >= MAX_ALARMS) break
    }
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
    scheduleUpcoming(appContext)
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
        try {
          alarmManager.setExactAndAllowWhileIdle(
            AlarmManager.RTC_WAKEUP,
            at,
            pendingIntent
          )
          return
        } catch (_: SecurityException) {
          // Permission can be revoked between the check and the call.
        }
      }
      try {
        alarmManager.setAndAllowWhileIdle(
          AlarmManager.RTC_WAKEUP,
          at,
          pendingIntent
        )
      } catch (_: SecurityException) {
        // Ignore alarms that the platform refuses to schedule.
      }
    } else {
      try {
        alarmManager.setExact(AlarmManager.RTC_WAKEUP, at, pendingIntent)
      } catch (_: SecurityException) {
        // Ignore alarms that the platform refuses to schedule.
      }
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
