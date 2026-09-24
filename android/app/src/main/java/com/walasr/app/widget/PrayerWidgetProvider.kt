package com.walasr.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.widget.RemoteViews
import com.walasr.app.MainActivity
import com.walasr.app.R
import org.json.JSONObject

open class PrayerWidgetProvider : AppWidgetProvider() {

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        when (intent.action) {
            Intent.ACTION_USER_PRESENT,
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_TIMEZONE_CHANGED,
            Intent.ACTION_TIME_CHANGED,
            ACTION_REFRESH -> {
                requestUpdate(context)
                PrayerWidgetSmallProvider.requestUpdate(context)
                PrayerWidgetHijriProvider.requestUpdate(context)
            }
        }
    }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (id in appWidgetIds) {
            val views = buildViews(context)
            appWidgetManager.updateAppWidget(id, views)
        }
    }

    companion object {
        const val PREFS_NAME = "com.walasr.app.widget_prefs"
        const val PREFS_KEY_PAYLOAD = "widget_payload"
        const val ACTION_REFRESH = "com.walasr.app.widget.ACTION_REFRESH"

        fun requestUpdate(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val cn = ComponentName(context, PrayerWidgetProvider::class.java)
            val ids = mgr.getAppWidgetIds(cn)
            if (ids.isNotEmpty()) {
                val views = buildViews(context)
                for (id in ids) {
                    mgr.updateAppWidget(id, views)
                }
            }
        }

        fun buildViews(context: Context): RemoteViews {
            val views = RemoteViews(context.packageName, R.layout.prayer_widget)
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val rawJson = prefs.getString(PREFS_KEY_PAYLOAD, null)

            // Click on root launches the app
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingLaunch = PendingIntent.getActivity(
                context,
                0,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_shell, pendingLaunch)

            // Refresh action
            val refreshIntent = Intent(context, PrayerWidgetProvider::class.java).apply {
                action = ACTION_REFRESH
            }
            val pendingRefresh = PendingIntent.getBroadcast(
                context,
                1,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_refresh_btn, pendingRefresh)

            if (rawJson.isNullOrEmpty()) {
                views.setTextViewText(R.id.widget_location, "Wal-Asr")
                views.setTextViewText(R.id.widget_hijri, "")
                views.setTextViewText(R.id.widget_next_name, "Wal-Asr")
                views.setTextViewText(R.id.widget_next_countdown, "Ouvrir l'application")
                return views
            }

            try {
                val json = JSONObject(rawJson)
                val cityName = json.optString("cityName", "Wal-Asr")
                val hijriDate = json.optString("hijriDate", "")
                val nextName = json.optString("nextPrayerName", "Dhouhr")
                val nextKey = json.optString("nextPrayerKey", "dhuhr").lowercase()
                val nextCountdown = json.optString("nextPrayerCountdown", "")

                views.setTextViewText(R.id.widget_location, cityName)
                views.setTextViewText(R.id.widget_hijri, hijriDate)
                views.setTextViewText(R.id.widget_next_name, nextName)
                views.setTextViewText(R.id.widget_next_countdown, nextCountdown)

                // Times
                val times = json.optJSONObject("times")
                val fajr = times?.optString("fajr", "05:53") ?: "05:53"
                val sunrise = times?.optString("sunrise", "07:40") ?: "07:40"
                val dhuhr = times?.optString("dhuhr", "13:43") ?: "13:43"
                val asr = times?.optString("asr", "17:02") ?: "17:02"
                val maghrib = times?.optString("maghrib", "19:44") ?: "19:44"
                val isha = times?.optString("isha", "21:25") ?: "21:25"

                views.setTextViewText(R.id.time_fajr, fajr)
                views.setTextViewText(R.id.time_sunrise, sunrise)
                views.setTextViewText(R.id.time_dhuhr, dhuhr)
                views.setTextViewText(R.id.time_asr, asr)
                views.setTextViewText(R.id.time_maghrib, maghrib)
                views.setTextViewText(R.id.time_isha, isha)

                // Highlight active cell with emerald
                val cells = mapOf(
                    "fajr" to Pair(R.id.cell_fajr, R.id.name_fajr),
                    "sunrise" to Pair(R.id.cell_sunrise, R.id.name_sunrise),
                    "dhuhr" to Pair(R.id.cell_dhuhr, R.id.name_dhuhr),
                    "asr" to Pair(R.id.cell_asr, R.id.name_asr),
                    "maghrib" to Pair(R.id.cell_maghrib, R.id.name_maghrib),
                    "isha" to Pair(R.id.cell_isha, R.id.name_isha)
                )

                for ((key, pair) in cells) {
                    val (cellId, nameId) = pair
                    if (key == nextKey) {
                        views.setInt(cellId, "setBackgroundResource", R.drawable.widget_row_highlight)
                        views.setTextColor(nameId, Color.WHITE)
                    } else {
                        views.setInt(cellId, "setBackgroundResource", R.drawable.widget_badge_anthracite)
                        views.setTextColor(nameId, Color.parseColor("#A1A7B4"))
                    }
                }

            } catch (e: Exception) {
                e.printStackTrace()
            }

            return views
        }
    }
}
