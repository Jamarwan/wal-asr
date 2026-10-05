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
            PrayerWidgetHijriSquareProvider.requestUpdate(reactContext)
            PrayerWidgetHijriProvider.requestUpdate(reactContext)
            PrayerWidgetFullProvider.requestUpdate(reactContext)
            PrayerWidgetVerseProvider.requestUpdate(reactContext)
            PrayerWidgetCelestialProvider.requestUpdate(reactContext)
            PrayerWidgetDashboardProvider.requestUpdate(reactContext)

            try {
                val jsonObj = org.json.JSONObject(json)
                val ongoingEnabled = jsonObj.optBoolean("ongoingNotification", true)
                if (ongoingEnabled) {
                    PrayerNotificationManager.updateOngoingNotification(reactContext, jsonObj)
                } else {
                    PrayerNotificationManager.cancelOngoingNotification(reactContext)
                }
            } catch (e: Exception) {
                e.printStackTrace()
            }

            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("E_WIDGET", e.message, e)
        }
    }
}
