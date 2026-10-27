package com.walasr.app.widget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.widget.RemoteViews
import com.walasr.app.MainActivity
import com.walasr.app.R
import org.json.JSONObject

object PrayerWidgetAvailability {

    const val KEY_TIME_ZONE_UNAVAILABLE = "locationTimeZoneUnavailable"

    fun isUnavailable(rawJson: String?): Boolean {
        if (rawJson.isNullOrEmpty()) return false
        return try {
            JSONObject(rawJson).optBoolean(KEY_TIME_ZONE_UNAVAILABLE, false)
        } catch (_: org.json.JSONException) {
            false
        }
    }

    fun buildViews(context: Context, rawJson: String?): RemoteViews {
        val json = rawJson?.let(::JSONObject)
        val language = json?.optString("language", "fr")?.lowercase() ?: "fr"
        val isDark = PrayerWidgetProvider.resolveIsDark(context, null, json)
        val goldTheme = json?.optString("goldTheme", "gold_24k") ?: "gold_24k"
        val accentColor = when {
            isDark -> Color.parseColor("#62B89A")
            goldTheme == "bordeaux" -> Color.parseColor("#7F1734")
            goldTheme == "cafe" -> Color.parseColor("#6F4E37")
            else -> Color.parseColor("#00798E")
        }
        val primaryColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
        val secondaryColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
        val backgroundRes = if (isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light
        val message = when (language) {
            "ar" -> "لم يتم تأكيد المنطقة الزمنية لموقع GPS."
            "en" -> "GPS time zone not confirmed."
            else -> "Fuseau GPS non confirmé."
        }
        val title = when (language) {
            "ar" -> "البيانات المحلية غير متاحة"
            "en" -> "Local data unavailable"
            else -> "Données locales indisponibles"
        }
        val action = when (language) {
            "ar" -> "حدّث الطقس أو افتح التطبيق."
            "en" -> "Refresh weather or open the app."
            else -> "Actualisez la météo ou ouvrez l'app."
        }

        return RemoteViews(context.packageName, R.layout.prayer_widget_unavailable).apply {
            setImageViewResource(R.id.widget_unavailable_card, backgroundRes)
            setTextColor(R.id.widget_unavailable_brand, accentColor)
            setTextColor(R.id.widget_unavailable_title, primaryColor)
            setTextColor(R.id.widget_unavailable_message, secondaryColor)
            setTextColor(R.id.widget_unavailable_action, accentColor)
            setTextViewText(R.id.widget_unavailable_title, title)
            setTextViewText(R.id.widget_unavailable_message, message)
            setTextViewText(R.id.widget_unavailable_action, action)
            setContentDescription(R.id.widget_unavailable_root, "$title. $message $action")

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingLaunch = PendingIntent.getActivity(
                context,
                999,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            setOnClickPendingIntent(R.id.widget_unavailable_root, pendingLaunch)
        }
    }

    fun createUnavailablePayload(
        language: String,
        previousPayload: String?
    ): String {
        val payload = JSONObject()
            .put(KEY_TIME_ZONE_UNAVAILABLE, true)
            .put("language", language)
        val previous = try {
            previousPayload?.let(::JSONObject)
        } catch (_: org.json.JSONException) {
            null
        }
        listOf("goldTheme", "isDark", "widgetSettings").forEach { key ->
            if (previous?.has(key) == true) payload.put(key, previous.opt(key))
        }
        return payload.toString()
    }
}
