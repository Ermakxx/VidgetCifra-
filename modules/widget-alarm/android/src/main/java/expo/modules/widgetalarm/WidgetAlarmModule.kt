package expo.modules.widgetalarm

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class WidgetAlarmModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WidgetAlarm")

    AsyncFunction("scheduleTimeline") { entriesJson: String ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      WidgetAlarmScheduler.scheduleTimeline(context, entriesJson)
    }

    AsyncFunction("cancelAlarms") {
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      WidgetAlarmScheduler.cancelAlarms(context)
    }

    AsyncFunction("isIgnoringBatteryOptimizations") {
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      BatteryOptimization.isIgnoringBatteryOptimizations(context)
    }

    AsyncFunction("requestIgnoreBatteryOptimizations") {
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      BatteryOptimization.requestIgnoreBatteryOptimizations(context)
    }
  }
}
