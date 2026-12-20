package expo.modules.widgetalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Restores scheduled ScheduleWidget alarms after device boot or app update. */
class BootCompletedReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == Intent.ACTION_BOOT_COMPLETED ||
        intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) {
      WidgetAlarmScheduler.restoreAlarms(context)
    }
  }
}
