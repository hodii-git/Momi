// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
package expo.modules.momiusage

import android.app.*
import android.content.Context
import android.content.Intent

/** The notifications the person actually reads: how close they are, when time is up and how the day is going. */
class Alerts(private val context: Context) {
  private val manager = context.getSystemService(NotificationManager::class.java)
  private val store = context.getSharedPreferences("momi_alerts", Context.MODE_PRIVATE)
  private var lastStatus = ""

  init {
    manager.createNotificationChannel(NotificationChannel("status", "Live screen time", NotificationManager.IMPORTANCE_LOW))
    manager.createNotificationChannel(NotificationChannel("alerts", "Limit warnings and daily check-ins", NotificationManager.IMPORTANCE_HIGH))
  }

  /** Opens MOMI on a screen (momi://go/<number>, see src/links.ts): 5 home, 9 progress. Works from a closed app too. */
  private fun open(go: Int): PendingIntent = PendingIntent.getActivity(context, go,
    Intent(Intent.ACTION_VIEW, android.net.Uri.parse("momi://go/$go")).setPackage(context.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

  private fun build(channel: String, title: String, body: String, go: Int = 5) = Notification.Builder(context, channel)
    .setSmallIcon(R.drawable.momi_note).setColor(0xFF00B8B8.toInt()).setContentTitle(title).setContentText(body)
    .setStyle(Notification.BigTextStyle().bigText(body)).setContentIntent(open(go))

  private fun time(ms: Long): String {
    val m = ms / 60000
    return if (m >= 60) "${m / 60}h ${m % 60}m" else "${m}m"
  }

  /** The ongoing notification. */
  fun status(used: Long, limit: Long, dayOff: Boolean): Notification {
    val title = when {
      dayOff -> "Day off: ${time(used)} so far"
      used >= limit -> "Limit reached: ${time(used)} of ${time(limit)}"
      else -> "${time(limit - used)} left today"
    }
    val body = if (dayOff) "No limit today." else "${time(used)} of ${time(limit)} used (${(used * 100 / maxOf(limit, 1)).coerceAtMost(100)}%)"
    return build("status", title, body).setOnlyAlertOnce(true).setOngoing(true).build()
  }

  fun update(used: Long, limit: Long, dayOff: Boolean) {
    val key = "${used / 60000}/$limit/$dayOff"
    if (key == lastStatus) return
    lastStatus = key
    manager.notify(7, status(used, limit, dayOff))
  }

  /** Sends once per day for each key. */
  private fun once(day: String, key: String, title: String, body: String, go: Int = 9) {
    val sent = store.getStringSet(day, emptySet())!!
    if (key in sent) return
    store.edit().clear().putStringSet(day, sent + key).apply()
    manager.notify(key.hashCode(), build("alerts", title, body, go).setAutoCancel(true).build())
  }

  fun cannotCover() {
    manager.notify(9, build("alerts", "Your stop screen could not show",
      "This phone did not display it, so nothing is blocked for the next 10 minutes. Please close the app yourself.").setAutoCancel(true).build())
  }

  private fun mark(day: String, keys: List<String>) {
    store.edit().putStringSet(day, store.getStringSet(day, emptySet())!! + keys).apply()
  }

  private fun label(packages: List<String>): String {
    for (p in packages) try {
      return context.packageManager.getApplicationLabel(context.packageManager.getApplicationInfo(p, 0)).toString()
    } catch (e: Exception) {}
    return "An app"
  }

  fun check(used: Long, limit: Long, dayOff: Boolean, groups: List<Pair<List<String>, Long>>, millis: Map<String, Long>, minute: Int, bedStart: Int) {
    val day = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
    if (bedStart >= 0 && minute in (bedStart - 15) until bedStart) once(day, "bed", "Bedtime in ${bedStart - minute} minutes", "Your limited apps rest soon. Wrap it up.", 5)
    if (!dayOff && limit > 0) {
      val left = limit - used
      // Only the most urgent step that applies is sent, the milder ones are skipped
      val steps = listOf(
        Triple("over", left <= 0, "That's your limit" to "You used all ${time(limit)}. Your apps are blocked until tomorrow."),
        Triple("m5", left <= 5 * 60000L, "${time(left)} left!" to "Finish what you are watching now."),
        Triple("m15", left <= 15 * 60000L, "${time(left)} left today" to "You are very close. Start wrapping up."),
        Triple("p75", used * 4 >= limit * 3, "75% of your time is gone" to "${time(left)} left. Save some for later?"),
        Triple("p50", used * 2 >= limit, "Halfway there" to "${time(used)} used, ${time(left)} left for today."))
      val hit = steps.indexOfFirst { it.second }
      if (hit >= 0) {
        once(day, steps[hit].first, steps[hit].third.first, steps[hit].third.second)
        mark(day, steps.drop(hit + 1).map { it.first })
      }
      for ((packages, own) in groups) {
        val spent = packages.sumOf { millis[it] ?: 0L }
        val name = label(packages)
        if (spent >= own) once(day, "over:${packages[0]}", "$name time is up", "You gave it ${time(own)} today.")
        else if (own - spent <= 5 * 60000L && spent > 0) once(day, "near:${packages[0]}", "${time(own - spent)} left on $name", "It will be blocked soon.")
      }
    }
    // How the day is going, at lunch and in the evening
    val share = used * 100 / maxOf(limit, 1)
    if (minute in 13 * 60 until 15 * 60) once(day, "midday", "Midday check: ${time(used)} so far",
      if (share < 40) "You are doing well. Keep it up." else "That is $share% of your day's time already.")
    if (minute in 20 * 60 until 23 * 60) once(day, "evening", "Today: ${time(used)} of ${time(limit)}",
      if (dayOff) "It was your day off." else if (used < limit) "${time(limit - used)} under your limit. Finish strong." else "Over the limit today. Tomorrow is a fresh start.")
  }
}
