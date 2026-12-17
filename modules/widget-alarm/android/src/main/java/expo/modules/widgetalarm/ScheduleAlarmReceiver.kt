package expo.modules.widgetalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Refreshes the ScheduleWidget snapshot when an exact AlarmManager trigger
 * fires (task 6.1, SPEC.md 5.1). The snapshot is precomputed by JS and stored
 * with the scheduled timeline.
 */
class ScheduleAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val firedAt = WidgetAlarmScheduler.resolveFiredTimestamp(intent)
      ?: System.currentTimeMillis()
    WidgetAlarmScheduler.applyEntryForTimestamp(context, firedAt)
  }
}
