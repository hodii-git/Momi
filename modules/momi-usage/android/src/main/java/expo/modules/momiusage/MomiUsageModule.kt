// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
package expo.modules.momiusage

import android.app.AppOpsManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.Uri
import android.os.PowerManager
import android.os.Process
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream

class MomiUsageModule : Module() {
  private val context: Context get() = appContext.reactContext!!

  override fun definition() = ModuleDefinition {
    Name("MomiUsage")

    // Stays the same when the app is reinstalled; only a hash of it is stored
    Function("deviceId") { Settings.Secure.getString(context.contentResolver, Settings.Secure.ANDROID_ID) ?: "" }
    Function("random") { bytes: Int -> Mongo.random(bytes) }
    AsyncFunction("mongo") { uri: String, db: String, command: String -> Mongo.run(uri, db, command) }

    AsyncFunction("apps") {
      val pm = context.packageManager
      pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
        .filter { it.activityInfo.packageName != context.packageName }
        .distinctBy { it.activityInfo.packageName }
        .map {
          val bitmap = Bitmap.createBitmap(72, 72, Bitmap.Config.ARGB_8888)
          it.loadIcon(pm).apply { setBounds(0, 0, 72, 72); draw(Canvas(bitmap)) }
          val out = ByteArrayOutputStream()
          bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
          mapOf("pkg" to it.activityInfo.packageName, "label" to it.loadLabel(pm).toString(),
            "icon" to "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP))
        }.sortedBy { (it["label"] as String).lowercase() }
    }

    Function("permissions") {
      val ops = context.getSystemService(AppOpsManager::class.java)
      @Suppress("DEPRECATION")
      val mode = ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
      mapOf("usage" to (mode == AppOpsManager.MODE_ALLOWED), "overlay" to Settings.canDrawOverlays(context),
        "battery" to context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName))
    }

    Function("request") { name: String ->
      val own = Uri.parse("package:" + context.packageName)
      val intent = when (name) {
        "usage" -> Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
        "overlay" -> Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, own)
        else -> Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, own)
      }
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    // Index 0 is today
    AsyncFunction("usage") { days: Int ->
      (0 until days).map { usage(context, startOfDay(it), if (it == 0) System.currentTimeMillis() else startOfDay(it - 1)).millis.mapValues { e -> (e.value / 60000).toInt() } }
    }

    // Index 0 is today. Each session: app, when it started (epoch ms) and how many seconds
    AsyncFunction("sessions") { days: Int ->
      (0 until days).map {
        sessions(context, startOfDay(it), if (it == 0) System.currentTimeMillis() else startOfDay(it - 1))
          .map { s -> mapOf("app" to s.app, "at" to s.at.toDouble(), "secs" to s.secs) }
      }
    }

    // The launcher icon is one of four activity-aliases (plugins/mood-icons.js)
    Function("icon") { name: String ->
      val pm = context.packageManager
      val names = listOf("good", "great", "close", "over")
      // The new one goes on first, so there is never a moment with no icon
      for (n in listOf(name) + names.filter { it != name }) {
        if (n !in names) continue
        val alias = ComponentName(context.packageName, context.packageName + ".Icon_" + n)
        val on = pm.getComponentEnabledSetting(alias).let { it == PackageManager.COMPONENT_ENABLED_STATE_ENABLED || (it == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && n == "good") }
        if (on != (n == name)) pm.setComponentEnabledSetting(alias,
          if (n == name) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
      }
    }

    Function("sitesReady") {
      val on = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""
      on.split(':').any { it.startsWith(context.packageName + "/") && it.endsWith("SiteService") }
    }

    Function("openAccessibility") {
      context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      Unit
    }

    Function("watch") { apps: List<String>, until: Double, options: String ->
      context.getSharedPreferences("momi", Context.MODE_PRIVATE).edit()
        .putStringSet("apps", apps.toSet()).putLong("until", until.toLong()).putString("options", options).apply()
      val service = Intent(context, LimitService::class.java)
      if (until > System.currentTimeMillis() && apps.isNotEmpty()) context.startForegroundService(service) else context.stopService(service)
      Unit
    }
  }
}
