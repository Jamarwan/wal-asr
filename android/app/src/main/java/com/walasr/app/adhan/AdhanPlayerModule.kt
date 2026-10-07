package com.walasr.app.adhan

import android.app.ForegroundServiceStartNotAllowedException
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import java.io.File

/**
 * AdhanPlayerModule - React Native bridge for AdhanPlayerService.
 *
 * Exposed to JS as NativeModules.WalAsrAdhanPlayer:
 *   play(soundName: string, prayerName: string)  — play a bundled res/raw adhan
 *   playUri(uri: string, prayerName: string)     — play a custom URI
 *   stop()                                       — stop current playback
 *   isPlaying()                                  — true while an adhan is playing
 *   setSchedule(items) / addAlarm(item)          — arm native adhan alarms (AdhanAlarmScheduler)
 *   cancelAll() / scheduledCount()               — manage native alarms
 *   canScheduleExactAlarms()                     — exact alarm permission state
 *   persistCustomAudio(uri)                      — copy a picked file into private storage
 *
 * These are called from prayerNotifications.ts when an adhan notification
 * fires (via notifee background/foreground event handler).
 *
 * Rejection codes:
 *   - "fgs_not_allowed" : Android 12+ refused to start the foreground service from
 *                         the background (no exact-alarm exemption window).
 *   - "adhan_start_failed" / "adhan_stop_failed" : any other error.
 */
class AdhanPlayerModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val appContext get() = reactApplicationContext.applicationContext

    override fun getName(): String = "WalAsrAdhanPlayer"

    @ReactMethod
    fun play(soundName: String, prayerName: String, promise: Promise) =
        start(promise) { AdhanPlayerService.playIntent(appContext, soundName, prayerName, "") }

    @ReactMethod
    fun playWithBody(soundName: String, prayerName: String, body: String, promise: Promise) =
        start(promise) { AdhanPlayerService.playIntent(appContext, soundName, prayerName, body) }

    @ReactMethod
    fun playUri(uri: String, prayerName: String, promise: Promise) =
        start(promise) { AdhanPlayerService.playUriIntent(appContext, uri, prayerName, "") }

    @ReactMethod
    fun playUriWithBody(uri: String, prayerName: String, body: String, promise: Promise) =
        start(promise) { AdhanPlayerService.playUriIntent(appContext, uri, prayerName, body) }

    @ReactMethod
    fun stop(promise: Promise) {
        try {
            appContext.stopService(AdhanPlayerService.stopIntent(appContext))
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("adhan_stop_failed", e.message, e)
        }
    }

    @ReactMethod
    fun isPlaying(promise: Promise) {
        promise.resolve(AdhanPlayerService.isPlaying)
    }

    // ---- Native scheduling (AdhanAlarmScheduler) -----------------------------

    /**
     * Replaces the full adhan schedule. Each item: { id, at, sound?, uri?, prayer }.
     * Pending snoozes are preserved.
     */
    @ReactMethod
    fun setSchedule(items: ReadableArray, promise: Promise) {
        try {
            val entries = (0 until items.size()).mapNotNull { i -> items.getMap(i)?.let(::toEntry) }
            AdhanAlarmScheduler.setSchedule(appContext, entries)
            promise.resolve(entries.size)
        } catch (e: Exception) {
            promise.reject("adhan_schedule_failed", e.message, e)
        }
    }

    @ReactMethod
    fun addAlarm(item: ReadableMap, promise: Promise) {
        try {
            val entry = toEntry(item) ?: return promise.reject("adhan_schedule_failed", "invalid entry")
            AdhanAlarmScheduler.add(appContext, entry)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("adhan_schedule_failed", e.message, e)
        }
    }

    @ReactMethod
    fun cancelAll(promise: Promise) {
        AdhanAlarmScheduler.cancelAll(appContext)
        promise.resolve(true)
    }

    @ReactMethod
    fun scheduledCount(promise: Promise) {
        promise.resolve(AdhanAlarmScheduler.count(appContext))
    }

    @ReactMethod
    fun canScheduleExactAlarms(promise: Promise) {
        promise.resolve(AdhanAlarmScheduler.canScheduleExact(appContext))
    }

    /**
     * Copies a picked audio file (content:// or cache file://) into private app
     * storage so it cannot be purged or have its permission revoked.
     * Resolves with the new file:// URI.
     */
    @ReactMethod
    fun persistCustomAudio(uri: String, promise: Promise) {
        persistCustomAudioWithKey(uri, "custom", promise)
    }

    @ReactMethod
    fun persistCustomAudioWithKey(uri: String, key: String?, promise: Promise) {
        try {
            val dir = File(appContext.filesDir, "adhan").apply { mkdirs() }
            val ext = uri.substringAfterLast('.', "mp3").substringBefore('?').take(5)
                .takeIf { it.matches(Regex("[A-Za-z0-9]+")) } ?: "mp3"
            val safeKey = (key ?: "custom").replace(Regex("[^a-zA-Z0-9_]"), "")
            val target = File(dir, "${safeKey}_${System.currentTimeMillis()}.$ext")
            val input = appContext.contentResolver.openInputStream(Uri.parse(uri))
                ?: return promise.reject("adhan_persist_failed", "cannot open $uri")
            input.use { src -> target.outputStream().use { dst -> src.copyTo(dst) } }
            // Remove previous custom files of the SAME key prefix only
            dir.listFiles()?.filter { it != target && it.name.startsWith("${safeKey}_") }?.forEach { it.delete() }
            promise.resolve(Uri.fromFile(target).toString())
        } catch (e: Exception) {
            promise.reject("adhan_persist_failed", e.message, e)
        }
    }

    private fun toEntry(m: ReadableMap): AdhanAlarmScheduler.Entry? {
        val id = if (m.hasKey("id")) m.getString("id") else null
        val at = if (m.hasKey("at")) m.getDouble("at").toLong() else 0L
        if (id.isNullOrEmpty() || at <= 0L) return null
        fun str(key: String) = if (m.hasKey(key) && !m.isNull(key)) m.getString(key) else null
        return AdhanAlarmScheduler.Entry(
            id = id,
            at = at,
            sound = str("sound"),
            uri = str("uri"),
            prayer = str("prayer").orEmpty(),
            body = str("body"),
        )
    }

    private inline fun start(promise: Promise, intent: () -> android.content.Intent) {
        try {
            ContextCompat.startForegroundService(appContext, intent())
            promise.resolve(true)
        } catch (e: Exception) {
            val notAllowed = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                e is ForegroundServiceStartNotAllowedException
            val code = if (notAllowed) "fgs_not_allowed" else "adhan_start_failed"
            Log.e(TAG, "Unable to start AdhanPlayerService ($code)", e)
            promise.reject(code, e.message, e)
        }
    }

    private companion object {
        const val TAG = "AdhanPlayerModule"
    }
}
