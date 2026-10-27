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

            PrayerWidgetSyncManager.register(reactContext)
            PrayerWidgetSyncManager.refreshAllWidgets(reactContext)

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

    @ReactMethod
    fun markTimeZoneUnavailable(language: String, promise: Promise) {
        try {
            val prefs = reactContext.getSharedPreferences(
                PrayerWidgetProvider.PREFS_NAME,
                Context.MODE_PRIVATE
            )
            val previousPayload = prefs.getString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, null)
            val unavailablePayload = PrayerWidgetAvailability.createUnavailablePayload(
                language,
                previousPayload
            )
            prefs.edit()
                .putString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, unavailablePayload)
                .apply()

            PrayerNotificationManager.cancelOngoingNotification(reactContext)
            PrayerWidgetSyncManager.refreshAllWidgets(reactContext)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("E_WIDGET_UNAVAILABLE", e.message, e)
        }
    }
}
