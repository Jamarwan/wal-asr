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

class PrayerWidgetSmallProvider : AppWidgetProvider() {

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        PrayerWidgetSyncManager.register(context)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        PrayerWidgetSyncManager.register(context)
        when (intent.action) {
            Intent.ACTION_USER_PRESENT,
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_TIMEZONE_CHANGED,
            Intent.ACTION_TIME_CHANGED,
            PrayerWidgetProvider.ACTION_REFRESH -> {
                requestUpdate(context)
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
        fun requestUpdate(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val cn = ComponentName(context, PrayerWidgetSmallProvider::class.java)
            val ids = mgr.getAppWidgetIds(cn)
            if (ids.isNotEmpty()) {
                val views = buildViews(context)
                for (id in ids) {
                    mgr.updateAppWidget(id, views)
                }
            }
        }

        fun buildViews(context: Context): RemoteViews {
            val views = RemoteViews(context.packageName, R.layout.prayer_widget_small)
            val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            val rawJson = prefs.getString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, null)

            // Click opens the app
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingLaunch = PendingIntent.getActivity(
                context,
                0,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_small_shell, pendingLaunch)

            var themePref = "auto"
            var opacityVal = 100

            if (!rawJson.isNullOrEmpty()) {
                try {
                    val json = JSONObject(rawJson)

                    val widgetSettings = json.optJSONObject("widgetSettings")
                    val config = widgetSettings?.optJSONObject("prayerWidgetSmall")
                    if (config != null) {
                        themePref = config.optString("theme", "auto")
                        opacityVal = config.optInt("opacity", 100)
                    }

                    val goldTheme = json.optString("goldTheme", "gold_24k")
                    val isRoseGold = goldTheme == "rose_gold"
                    val isCafe = goldTheme == "cafe" || goldTheme == "soft_pink"
                    val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref, json)
                    applyTheme(views, isDark, opacityVal, isRoseGold, isCafe)

                    val cityName = json.optString("cityName", "Wal-Asr")
                    val hijriDate = json.optString("hijriDate", "")

                    // Dynamically compute current next prayer & countdown based on real time
                    val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)
                    val nextName = dynamicState.activeName
                    val nextCountdown = dynamicState.countdownText
                    val scheduledTime = dynamicState.activeTime

                    views.setTextViewText(R.id.small_widget_location, cityName)
                    views.setTextViewText(R.id.small_widget_name, nextName)
                    views.setTextViewText(R.id.small_widget_time, scheduledTime.ifEmpty { "13:43" })
                    views.setTextViewText(R.id.small_widget_countdown, nextCountdown)
                    views.setTextViewText(R.id.small_widget_hijri, hijriDate)

                    PrayerWidgetUpdater.scheduleNextAlarm(context, dynamicState.millisUntilNext)
                } catch (e: Exception) {
                    e.printStackTrace()
                }
            } else {
                val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref)
                applyTheme(views, isDark, opacityVal, false)
            }
            return views
        }

        private fun applyTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int, isRoseGold: Boolean = false, isCafe: Boolean = false) {
            val cardRes = if (isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light
            views.setImageViewResource(R.id.widget_small_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_small_card, "setImageAlpha", alpha255)

            val locationColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
            val nameColor = if (isDark) Color.parseColor("#46A081") else if (isCafe) Color.parseColor("#6F4E37") else if (isRoseGold) Color.parseColor("#7F1734") else Color.parseColor("#00798E")
            val timeColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val countdownBgRes = if (isDark) {
                R.drawable.widget_badge_emerald_dark
            } else if (isCafe) {
                R.drawable.widget_badge_cafe_light
            } else if (isRoseGold) {
                R.drawable.widget_badge_terracotta_light
            } else {
                R.drawable.widget_badge_emerald_light
            }
            val countdownTextColor = if (isDark) Color.parseColor("#F2E7D2") else if (isCafe) Color.parseColor("#6F4E37") else if (isRoseGold) Color.parseColor("#7F1734") else Color.parseColor("#00798E")
            val hijriColor = Color.parseColor("#CFAE68")

            views.setTextColor(R.id.small_widget_location, locationColor)
            views.setTextColor(R.id.small_widget_name, nameColor)
            views.setTextColor(R.id.small_widget_time, timeColor)
            views.setInt(R.id.small_widget_countdown_badge, "setBackgroundResource", countdownBgRes)
            views.setTextColor(R.id.small_widget_countdown, countdownTextColor)
            views.setTextColor(R.id.small_widget_hijri, hijriColor)
        }
    }
}
