// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
package expo.modules.momiusage

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context

class Snapshot(val millis: Map<String, Long>, val foreground: String?)

/** Time on screen per app between two moments, from Android's usage events. */
fun usage(context: Context, from: Long, to: Long): Snapshot {
  val events = (context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager).queryEvents(from, to)
  val event = UsageEvents.Event()
  val started = HashMap<String, Long>()
  val total = HashMap<String, Long>()
  var front: String? = null
  while (events.hasNextEvent()) {
    events.getNextEvent(event)
    val app = event.packageName
    if (event.eventType == 1) { started.putIfAbsent(app, event.timeStamp); front = app }
    else if (event.eventType == 2 || event.eventType == 23) {
      started.remove(app)?.let { total.merge(app, event.timeStamp - it, Long::plus) }
    }
  }
  started.forEach { (app, since) -> total.merge(app, to - since, Long::plus) }
  return Snapshot(total, front)
}

class Session(val app: String, val at: Long, val secs: Int)

/** Every time an app was on screen between two moments. Same rules as usage(), so the seconds add up to the same minutes. */
fun sessions(context: Context, from: Long, to: Long): List<Session> {
  val events = (context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager).queryEvents(from, to)
  val event = UsageEvents.Event()
  val started = HashMap<String, Long>()
  val out = ArrayList<Session>()
  fun close(app: String, since: Long, end: Long) { val secs = ((end - since) / 1000).toInt(); if (secs >= 1) out.add(Session(app, since, secs)) }
  while (events.hasNextEvent()) {
    events.getNextEvent(event)
    val app = event.packageName
    if (event.eventType == 1) started.putIfAbsent(app, event.timeStamp)
    else if (event.eventType == 2 || event.eventType == 23) started.remove(app)?.let { close(app, it, event.timeStamp) }
  }
  started.forEach { (app, since) -> close(app, since, to) }
  return out.sortedBy { it.at }
}

fun startOfDay(daysAgo: Int): Long = java.util.Calendar.getInstance().apply {
  set(java.util.Calendar.HOUR_OF_DAY, 0); set(java.util.Calendar.MINUTE, 0)
  set(java.util.Calendar.SECOND, 0); set(java.util.Calendar.MILLISECOND, 0)
  add(java.util.Calendar.DATE, -daysAgo)
}.timeInMillis
