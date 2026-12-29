// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
package expo.modules.momiusage

import android.app.*
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebViewClient
import android.view.PixelCopy
import android.graphics.Bitmap
import android.webkit.WebView
import android.widget.FrameLayout
import android.view.animation.OvershootInterpolator
import android.view.animation.AccelerateDecelerateInterpolator
import android.text.style.ForegroundColorSpan
import android.text.Spanned
import android.text.SpannableString
import android.graphics.drawable.GradientDrawable
import android.graphics.Typeface
import android.animation.ValueAnimator
import android.animation.ObjectAnimator
import android.animation.Animator
import android.content.*
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.*
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView

/** Covers the chosen apps once their combined time today reaches the limit. */
class LimitService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private var cover: View? = null
  private var front: String? = null

  override fun onBind(intent: Intent?): IBinder? = null

  private val alerts by lazy { Alerts(this) }
  private var stage: View? = null
  private var late = listOf<View>()
  private var drawn = false
  private var brokenUntil = 0L

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val note = alerts.status(0, getSharedPreferences("momi", MODE_PRIVATE).getString("options", null)?.let { org.json.JSONObject(it).optInt("minutes", 120) * 60000L } ?: 7200000L, false)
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
      val options = org.json.JSONObject(prefs.getString("options", "{}")!!)
      val clock = java.util.Calendar.getInstance()
      val minute = clock.get(java.util.Calendar.HOUR_OF_DAY) * 60 + clock.get(java.util.Calendar.MINUTE)
      val from = options.optInt("bedStart", -1)
      val to = options.optInt("bedEnd", -1)
      // Bedtime may run past midnight
      val bedtime = from >= 0 && if (from <= to) minute in from until to else minute >= from || minute < to
      val paused = System.currentTimeMillis() < options.optLong("pausedUntil", 0)
      // 0 is Sunday
      val off = options.optJSONArray("offDays")
      val dayOff = off != null && (0 until off.length()).any { off.getInt(it) == clock.get(java.util.Calendar.DAY_OF_WEEK) - 1 }
      val over = !dayOff && used >= options.optInt("minutes", 120) * 60000L
      // The app in front may have a smaller limit of its own
      val groups = options.optJSONArray("groups")
      val appOver = !dayOff && groups != null && (0 until groups.length()).any { i ->
        val group = groups.getJSONObject(i)
        val list = group.getJSONArray("pkgs")
        val pkgs = (0 until list.length()).map { list.getString(it) }
        front in pkgs && pkgs.sumOf { now.millis[it] ?: 0L } >= group.getInt("limit") * 60000L
      }
      val own = if (groups == null) emptyList() else (0 until groups.length()).map { i ->
        val group = groups.getJSONObject(i)
        val list = group.getJSONArray("pkgs")
        (0 until list.length()).map { list.getString(it) } to group.getInt("limit") * 60000L
      }
      val limit = options.optInt("minutes", 120) * 60000L
      alerts.update(used, limit, dayOff)
      alerts.check(used, limit, dayOff, own, now.millis, minute, from)
      val message = when {
        bedtime -> "Shh, it's bedtime.\nThese apps are resting until morning."
        over -> "Time's up for today!\nYou hit your total limit. Go enjoy something real."
        else -> "That's it for this app today!\nYou hit the time you gave it."
      }
      if (front in apps && !paused && (bedtime || over || appOver)) show(message, if (bedtime) "sleep" else "toomuch") else hide()
    } catch (e: Exception) { hide() }
    handler.postDelayed({ tick() }, 1500)
  }

  private val running = mutableListOf<Animator>()

  private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

  private fun round(color: Int, radius: Int) = GradientDrawable().apply { setColor(color); cornerRadius = dp(radius).toFloat() }

  private fun loop(view: View, property: String, time: Long, vararg values: Float) =
    ObjectAnimator.ofFloat(view, property, *values).apply {
      duration = time
      repeatCount = ValueAnimator.INFINITE
      repeatMode = ValueAnimator.REVERSE
      interpolator = AccelerateDecelerateInterpolator()
      running.add(this)
      start()
    }

  /** Momi bounces in, floats over pulsing rings and says why the app is covered. */
  private var web: WebView? = null

  private fun show(message: String, mood: String) {
    if (cover != null || System.currentTimeMillis() < brokenUntil) return
    if (!getSystemService(PowerManager::class.java).isInteractive) return
    val navy = Color.parseColor("#14213D")
    val layout = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(dp(28), dp(48), dp(28), dp(36))
      background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(Color.parseColor("#C9F2F7"), Color.parseColor("#F4FCFC"), Color.parseColor("#FFE3EC")))
    }

    val stage = FrameLayout(this).apply { clipChildren = false }
    layout.clipChildren = false
    repeat(3) { i ->
      val ring = View(this).apply { background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(Color.parseColor("#3300C4C4")) } }
      stage.addView(ring, FrameLayout.LayoutParams(dp(230), dp(230), Gravity.CENTER))
      for (property in listOf("scaleX", "scaleY", "alpha")) {
        running.add(ObjectAnimator.ofFloat(ring, property, if (property == "alpha") 1f else 0.8f, if (property == "alpha") 0f else 1.5f).apply {
          duration = 2400; startDelay = i * 800L; repeatCount = ValueAnimator.INFINITE; start()
        })
      }
    }
    val momi = WebView(this).apply {
      setBackgroundColor(Color.TRANSPARENT)
      settings.javaScriptEnabled = true
      settings.allowFileAccess = true
      loadUrl("file:///android_asset/momi.html#$mood")
    }
    momi.webViewClient = object : WebViewClient() {
      override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
        dropWeb()
        return true
      }
    }
    web = momi
    stage.addView(momi, FrameLayout.LayoutParams(dp(330), dp(287), Gravity.CENTER))
    layout.addView(stage, LinearLayout.LayoutParams(-1, dp(310)))

    val bubble = TextView(this).apply {
      textSize = 21f; setTextColor(navy); gravity = Gravity.CENTER; typeface = Typeface.DEFAULT_BOLD
      background = round(Color.WHITE, 24); setPadding(dp(20), dp(20), dp(20), dp(20)); minLines = 4
    }
    layout.addView(bubble, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(12) })
    // Typed out letter by letter; the unwritten rest is invisible so the bubble keeps its size
    running.add(ValueAnimator.ofInt(0, message.length).apply {
      duration = message.length * 35L; startDelay = 500; interpolator = null
      addUpdateListener {
        val n = it.animatedValue as Int
        bubble.text = SpannableString(message).apply { setSpan(ForegroundColorSpan(Color.TRANSPARENT), n, message.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE) }
      }
      bubble.text = SpannableString(message).apply { setSpan(ForegroundColorSpan(Color.TRANSPARENT), 0, message.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE) }
      start()
    })

    val button = TextView(this).apply {
      text = "Go to home screen"; textSize = 17f; setTextColor(Color.WHITE); gravity = Gravity.CENTER; typeface = Typeface.DEFAULT_BOLD
      background = round(Color.parseColor("#00B8B8"), 99); setPadding(0, dp(17), 0, dp(17))
      setOnClickListener {
        front = null
        hide()
        startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }
    layout.addView(button, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(24) })
    loop(button, "scaleX", 900, 1f, 1.035f)
    loop(button, "scaleY", 900, 1f, 1.035f)

    drawn = false
    layout.viewTreeObserver.addOnDrawListener { drawn = true }
    try {
      getSystemService(WindowManager::class.java).addView(layout, WindowManager.LayoutParams(-1, -1,
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED, PixelFormat.OPAQUE))
    } catch (e: Exception) {
      dropWeb()
      giveUp()
      return
    }
    cover = layout
    this.stage = stage
    late = listOf(bubble, button)
    handler.postDelayed(verify, 2000)

    // Entrance
    stage.scaleX = 0.2f; stage.scaleY = 0.2f; stage.translationY = dp(220).toFloat()
    stage.animate().scaleX(1f).scaleY(1f).translationY(0f).setDuration(750).setInterpolator(OvershootInterpolator(1.6f)).start()
    listOf<View>(bubble, button).forEachIndexed { i, v ->
      v.alpha = 0f; v.translationY = dp(60).toFloat()
      v.animate().alpha(1f).translationY(0f).setStartDelay(350L + i * 250L).setDuration(450).setInterpolator(OvershootInterpolator()).start()
    }
  }

  /** Checks that the person can really see the cover. If not, it comes down and nothing is blocked for a while. */
  private val verify = Runnable {
    val view = cover ?: return@Runnable
    if (!getSystemService(PowerManager::class.java).isInteractive) {
      hide()
      return@Runnable
    }
    // Whatever the animations managed, show everything in its final place
    stage?.let { it.animate().cancel(); it.scaleX = 1f; it.scaleY = 1f; it.translationY = 0f }
    late.forEach { it.animate().cancel(); it.alpha = 1f; it.translationY = 0f }
    if (!drawn || !view.isAttachedToWindow || view.width == 0 || view.height == 0) giveUp()
    else if (Build.VERSION.SDK_INT >= 34) view.postDelayed({ look(view) }, 100)
  }

  /** Reads back what is on screen and looks for a black rectangle where the cover should be. */
  private fun look(view: View) {
    if (Build.VERSION.SDK_INT < 34 || cover !== view) return
    try {
      PixelCopy.request(PixelCopy.Request.Builder.ofWindow(view).build(), mainExecutor) { result ->
        if (cover !== view) return@request
        if (result.status == PixelCopy.ERROR_SOURCE_NO_DATA) giveUp()
        else if (result.status == PixelCopy.SUCCESS) {
          val shot = result.bitmap
          if (black(shot, 0, 0, shot.width, shot.height)) giveUp()
          else web?.let {
            val at = IntArray(2)
            it.getLocationInWindow(at)
            // Only the animation is broken: keep the message and button, drop the animation
            if (black(shot, at[0] + it.width / 4, at[1] + it.height / 4, it.width / 2, it.height / 2)) dropWeb()
          }
        }
      }
    } catch (e: IllegalArgumentException) {
      giveUp()
    }
  }

  private fun black(shot: Bitmap, left: Int, top: Int, width: Int, height: Int): Boolean {
    var dark = 0
    var seen = 0
    for (i in 0 until 20) for (j in 0 until 20) {
      val x = left + width * i / 20
      val y = top + height * j / 20
      if (x < 0 || y < 0 || x >= shot.width || y >= shot.height) continue
      val c = shot.getPixel(x, y)
      seen++
      if (Color.red(c) < 18 && Color.green(c) < 18 && Color.blue(c) < 18) dark++
    }
    return seen > 0 && dark * 100 >= seen * 95
  }

  private fun dropWeb() {
    web?.let { (it.parent as? FrameLayout)?.removeView(it); it.destroy() }
    web = null
  }

  private fun giveUp() {
    brokenUntil = System.currentTimeMillis() + 10 * 60000L
    hide()
    alerts.cannotCover()
  }

  private fun hide() {
    handler.removeCallbacks(verify)
    running.forEach { it.cancel() }
    running.clear()
    cover?.let { getSystemService(WindowManager::class.java).removeView(it)
      web?.destroy()
      web = null }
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
