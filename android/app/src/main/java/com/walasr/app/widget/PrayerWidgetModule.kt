package com.walasr.app.widget

import android.content.Context
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class PrayerWidgetModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "PrayerWidget"

    @ReactMethod
    fun setData(json: String, promise: Promise) {
        try {
            val prefs = reactContext.getSharedPreferences(
                PrayerWidgetProvider.PREFS_NAME,
                Context.MODE_PRIVATE
            )
            prefs.edit().putString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, json).apply()

            PrayerWidgetProvider.requestUpdate(reactContext)
            PrayerWidgetSmallProvider.requestUpdate(reactContext)
            PrayerWidgetHijriProvider.requestUpdate(reactContext)

            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("E_WIDGET", e.message, e)
        }
    }
}
