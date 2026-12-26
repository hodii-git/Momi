package expo.modules.momiusage

import android.app.*
import android.content.*
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.*
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/** Covers the chosen apps once their combined time today reaches the limit. */
class LimitService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private var cover: View? = null
  private var front: String? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    getSystemService(NotificationManager::class.java)
      .createNotificationChannel(NotificationChannel("limit", "Limit watcher", NotificationManager.IMPORTANCE_MIN))
    val note = Notification.Builder(this, "limit").setSmallIcon(applicationInfo.icon).setContentTitle("MOMI is watching your limit").build()
    if (Build.VERSION.SDK_INT >= 34) startForeground(7, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE) else startForeground(7, note)
    handler.removeCallbacksAndMessages(null)
    tick()
    return START_STICKY
  }

  private fun tick() {
    val prefs = getSharedPreferences("momi", MODE_PRIVATE)
    if (System.currentTimeMillis() > prefs.getLong("until", 0)) { stopSelf(); return }
    try {
      val apps = prefs.getStringSet("apps", emptySet())!!
      val now = usage(this, startOfDay(0), System.currentTimeMillis())
      now.foreground?.let { front = it }
      val used = apps.sumOf { now.millis[it] ?: 0L }
      if (front in apps && used >= prefs.getInt("minutes", 120) * 60000L) show() else hide()
    } catch (e: Exception) { hide() }
    handler.postDelayed({ tick() }, 1500)
  }

  private fun show() {
    if (cover != null) return
    val layout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setBackgroundColor(Color.parseColor("#14213D")); setPadding(60, 60, 60, 60) }
    layout.addView(TextView(this).apply { text = "Time's up for today\n\nYou reached the limit you set."; textSize = 24f; setTextColor(Color.WHITE); gravity = Gravity.CENTER })
    layout.addView(Button(this).apply {
      text = "Go to home screen"
      setOnClickListener {
        front = null
        hide()
        startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    })
    getSystemService(WindowManager::class.java).addView(layout, WindowManager.LayoutParams(-1, -1,
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, PixelFormat.OPAQUE))
    cover = layout
  }

  private fun hide() {
    cover?.let { getSystemService(WindowManager::class.java).removeView(it) }
    cover = null
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    hide()
    super.onDestroy()
  }
}

class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
    if (context.getSharedPreferences("momi", Context.MODE_PRIVATE).getLong("until", 0) > System.currentTimeMillis())
      context.startForegroundService(Intent(context, LimitService::class.java))
  }
}
