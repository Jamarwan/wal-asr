package com.walasr.app.adhan

import android.content.Intent
import android.os.Build
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * AdhanPlayerModule - React Native bridge for AdhanPlayerService.
 *
 * Exposed to JS as NativeModules.WalAsrAdhanPlayer:
 *   play(soundName: string)        — play a bundled res/raw adhan
 *   playUri(uri: string)           — play a custom URI
 *   stop()                         — stop current playback
 *
 * These are called from prayerNotifications.ts when an adhan notification
 * fires (via notifee background/foreground event handler).
 */
class AdhanPlayerModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

    override fun getName(): String = "WalAsrAdhanPlayer"

    @ReactMethod
    fun play(soundName: String, prayerName: String, promise: Promise) {
        try {
            val intent = AdhanPlayerService.playIntent(context, soundName, prayerName)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("adhan_play_failed", e.message, e)
        }
    }

    @ReactMethod
    fun playUri(uri: String, prayerName: String, promise: Promise) {
        try {
            val intent = AdhanPlayerService.playUriIntent(context, uri, prayerName)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("adhan_play_uri_failed", e.message, e)
        }
    }

    @ReactMethod
    fun stop(promise: Promise) {
        try {
            context.stopService(AdhanPlayerService.stopIntent(context))
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("adhan_stop_failed", e.message, e)
        }
    }
}
