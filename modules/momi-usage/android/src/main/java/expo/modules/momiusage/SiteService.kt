package expo.modules.momiusage

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.net.Uri
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/** Reads only the address bar of the browsers below, and covers a site the person chose to block. */
class SiteService : AccessibilityService() {
  private var cover: View? = null

  private val bars = mapOf(
    "com.android.chrome" to "url_bar", "com.chrome.beta" to "url_bar", "com.brave.browser" to "url_bar", "com.microsoft.emmx" to "url_bar",
    "com.sec.android.app.sbrowser" to "location_bar_edit_text", "org.mozilla.firefox" to "mozac_browser_toolbar_url_view",
    "com.opera.browser" to "url_field", "com.opera.mini.native" to "url_field", "com.duckduckgo.mobile.android" to "omnibarTextInput")

  override fun onAccessibilityEvent(event: AccessibilityEvent) {
    val browser = event.packageName?.toString() ?: return
    val id = bars[browser] ?: return
    val prefs = getSharedPreferences("momi", MODE_PRIVATE)
    if (System.currentTimeMillis() > prefs.getLong("until", 0)) { hide(); return }
    val options = try { org.json.JSONObject(prefs.getString("options", "{}")!!) } catch (e: Exception) { return }
    val sites = options.optJSONArray("sites") ?: return
    if (System.currentTimeMillis() < options.optLong("pausedUntil", 0)) { hide(); return }
    val root = rootInActiveWindow ?: return
    val bar = root.findAccessibilityNodeInfosByViewId("$browser:id/$id").firstOrNull() ?: return
    // Still typing: wait until the page is opened
    if (bar.isFocused) return
    val host = host(bar.text?.toString() ?: return) ?: return
    val hit = (0 until sites.length()).map { sites.getString(it) }.firstOrNull { host == it || host.endsWith(".$it") }
    if (hit != null) show(hit, browser) else hide()
  }

  private fun host(text: String): String? {
    val value = text.trim().lowercase().substringAfter("://").substringBefore('/').substringBefore('?').removePrefix("www.")
    return value.takeIf { it.contains('.') && !it.contains(' ') }
  }

  private fun show(site: String, browser: String) {
    if (cover != null) return
    val layout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setBackgroundColor(Color.parseColor("#14213D")); setPadding(60, 60, 60, 60); isClickable = true }
    layout.addView(TextView(this).apply { text = "Momi blocked $site\n\nYou asked me to keep you off this one."; textSize = 22f; setTextColor(Color.WHITE); gravity = Gravity.CENTER; setPadding(0, 0, 0, 48) })
    layout.addView(Button(this).apply {
      text = "Leave this site"
      // A fresh page, so the person is never stuck on the blocked one
      setOnClickListener {
        hide()
        try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com")).setPackage(browser).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        catch (e: Exception) { performGlobalAction(GLOBAL_ACTION_HOME) }
      }
    })
    layout.addView(Button(this).apply { text = "Go to home screen"; setOnClickListener { hide(); performGlobalAction(GLOBAL_ACTION_HOME) } })
    getSystemService(WindowManager::class.java).addView(layout, WindowManager.LayoutParams(-1, -1,
      WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, PixelFormat.OPAQUE))
    cover = layout
  }

  private fun hide() {
    cover?.let { getSystemService(WindowManager::class.java).removeView(it) }
    cover = null
  }

  override fun onInterrupt() {}
  override fun onDestroy() { hide(); super.onDestroy() }
}
