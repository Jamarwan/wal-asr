package com.walasr.app.adhan

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.util.Log
import com.walasr.app.MainActivity
import org.json.JSONArray
import org.json.JSONObject

/**
 * AdhanAlarmScheduler - native, JS-independent adhan scheduling.
 *
 * WHY:
 * Starting AdhanPlayerService from the notifee DELIVERED event requires a headless JS
 * cold start (several seconds). On Android 12+ that often misses the short window in
 * which a background app may start a foreground service -> silent adhan.
 *
 * Here each adhan is an AlarmManager.setAlarmClock() alarm whose PendingIntent hits
 * AdhanAlarmReceiver, which starts the service immediately (pure native, < 50 ms).
 * setAlarmClock():
 *   - fires exactly, even in Doze (no 9-minute allow-while-idle quota)
 *   - grants the foreground-service start exemption on Android 12+
 *
 * Entries are persisted in SharedPreferences so they survive reboot, app update,
 * time / timezone changes (re-armed by AdhanAlarmReceiver).
 */
object AdhanAlarmScheduler {
    private const val TAG = "AdhanAlarmScheduler"
    private const val PREFS = "wal_asr_adhan_alarms"
    private const val KEY_ENTRIES = "entries"
    const val SNOOZE_PREFIX = "snooze_"

    data class Entry(
        val id: String,
        val at: Long,
        val sound: String?,
        val uri: String?,
        val prayer: String,
        val body: String? = null,
    ) {
        fun toJson(): JSONObject = JSONObject().apply {
            put("id", id)
            put("at", at)
            sound?.let { put("sound", it) }
            uri?.let { put("uri", it) }
            put("prayer", prayer)
            body?.let { put("body", it) }
        }

        companion object {
            fun fromJson(o: JSONObject): Entry? {
                val id = o.optString("id").takeIf { it.isNotEmpty() } ?: return null
                val at = o.optLong("at", 0L).takeIf { it > 0 } ?: return null
                return Entry(
                    id = id,
                    at = at,
                    sound = o.optString("sound").takeIf { it.isNotEmpty() },
                    uri = o.optString("uri").takeIf { it.isNotEmpty() },
                    prayer = o.optString("prayer"),
                    body = o.optString("body").takeIf { it.isNotEmpty() },
                )
            }
        }
    }

    // ---- Public API ----------------------------------------------------------

    /**
     * Replaces the whole prayer schedule. Pending snoozes are preserved.
     */
    @Synchronized
    fun setSchedule(context: Context, entries: List<Entry>) {
        val now = System.currentTimeMillis()
        val previous = load(context)
        previous.forEach { cancelAlarm(context, it) }
        val keptSnoozes = previous.filter { it.id.startsWith(SNOOZE_PREFIX) && it.at > now }
        val next = (entries.filter { it.at > now } + keptSnoozes).distinctBy { it.id }
        next.forEach { arm(context, it) }
        save(context, next)
        Log.d(TAG, "Schedule set: ${next.size} adhan alarm(s)")
    }

    @Synchronized
    fun add(context: Context, entry: Entry) {
        if (entry.at <= System.currentTimeMillis()) return
        val list = load(context).filter { it.id != entry.id } + entry
        arm(context, entry)
        save(context, list)
    }

    @Synchronized
    fun cancel(context: Context, id: String) {
        val list = load(context)
        list.filter { it.id == id }.forEach { cancelAlarm(context, it) }
        save(context, list.filter { it.id != id })
    }

    @Synchronized
    fun cancelAll(context: Context) {
        load(context).forEach { cancelAlarm(context, it) }
        save(context, emptyList())
    }

    /** Re-arms every persisted future alarm (boot, update, time change...). */
    @Synchronized
    fun rearmAll(context: Context) {
        val now = System.currentTimeMillis()
        val future = load(context).filter { it.at > now }
        future.forEach { arm(context, it) }
        save(context, future)
        Log.d(TAG, "Re-armed ${future.size} adhan alarm(s)")
    }

    /** Called by the receiver once an alarm has fired. */
    @Synchronized
    fun consume(context: Context, id: String): Entry? {
        val list = load(context)
        val entry = list.firstOrNull { it.id == id }
        save(context, list.filter { it.id != id })
        return entry
    }

    fun canScheduleExact(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return am.canScheduleExactAlarms()
    }

    fun count(context: Context): Int = load(context).size

    // ---- AlarmManager --------------------------------------------------------

    private fun firePendingIntent(context: Context, entry: Entry, create: Boolean): PendingIntent? {
        val intent = Intent(context, AdhanAlarmReceiver::class.java).apply {
            action = AdhanAlarmReceiver.ACTION_FIRE
            // Unique data URI => one distinct PendingIntent per entry id.
            data = Uri.parse("walasr://adhan/${Uri.encode(entry.id)}")
            putExtra(AdhanAlarmReceiver.EXTRA_ID, entry.id)
            putExtra(AdhanPlayerService.EXTRA_SOUND, entry.sound)
            putExtra(AdhanPlayerService.EXTRA_URI, entry.uri)
            putExtra(AdhanPlayerService.EXTRA_PRAYER, entry.prayer)
            putExtra(AdhanPlayerService.EXTRA_BODY, entry.body)
        }
        val flags = PendingIntent.FLAG_IMMUTABLE or
            if (create) PendingIntent.FLAG_UPDATE_CURRENT else PendingIntent.FLAG_NO_CREATE
        return PendingIntent.getBroadcast(context, 0, intent, flags)
    }

    private fun arm(context: Context, entry: Entry) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val pi = firePendingIntent(context, entry, create = true) ?: return
        try {
            if (canScheduleExact(context)) {
                val show = PendingIntent.getActivity(
                    context, 0,
                    Intent(context, MainActivity::class.java),
                    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                )
                am.setAlarmClock(AlarmManager.AlarmClockInfo(entry.at, show), pi)
            } else {
                // Degraded mode (exact alarms revoked): may be late, and the receiver
                // falls back to a sound notification if the service is refused.
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, entry.at, pi)
            }
        } catch (e: SecurityException) {
            Log.e(TAG, "Exact alarm refused, using inexact alarm for ${entry.id}", e)
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, entry.at, pi)
        }
    }

    private fun cancelAlarm(context: Context, entry: Entry) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        firePendingIntent(context, entry, create = false)?.let {
            am.cancel(it)
            it.cancel()
        }
    }

    // ---- Persistence ---------------------------------------------------------

    private fun load(context: Context): List<Entry> {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(KEY_ENTRIES, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).mapNotNull { Entry.fromJson(arr.getJSONObject(it)) }
        } catch (e: Exception) {
            Log.w(TAG, "Corrupted schedule, resetting", e)
            emptyList()
        }
    }

    private fun save(context: Context, entries: List<Entry>) {
        val arr = JSONArray().apply { entries.forEach { put(it.toJson()) } }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString(KEY_ENTRIES, arr.toString()).apply()
    }
}
