package com.walasr.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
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
                PrayerWidgetHijriSquareProvider.requestUpdate(context)
                PrayerWidgetHijriProvider.requestUpdate(context)
                PrayerWidgetFullProvider.requestUpdate(context)
                PrayerWidgetVerseProvider.requestUpdate(context)
                PrayerWidgetCelestialProvider.requestUpdate(context)
                PrayerNotificationManager.updateOngoingNotification(context)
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

        fun resolveIsDark(context: Context, themePref: String?, json: JSONObject? = null): Boolean {
            return when (themePref?.lowercase()) {
                "dark" -> true
                "light" -> false
                else -> {
                    if (json != null && json.has("isDark")) {
                        json.optBoolean("isDark")
                    } else {
                        val nightMask = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
                        nightMask == Configuration.UI_MODE_NIGHT_YES
                    }
                }
            }
        }

        fun getDrawableRes(context: Context, name: String, fallback: Int): Int {
            val id = context.resources.getIdentifier(name, "drawable", context.packageName)
            return if (id != 0) id else fallback
        }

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

            var themePref = "auto"
            var opacityVal = 100

            if (rawJson.isNullOrEmpty()) {
                val isDark = resolveIsDark(context, themePref)
                applyTheme(views, isDark, opacityVal)
                views.setTextViewText(R.id.widget_location, "Wal-Asr")
                views.setTextViewText(R.id.widget_hijri, "")
                views.setTextViewText(R.id.widget_next_name, "Wal-Asr")
                views.setTextViewText(R.id.widget_next_countdown, "Ouvrir l'application")
                return views
            }

            try {
                val json = JSONObject(rawJson)

                val widgetSettings = json.optJSONObject("widgetSettings")
                val prayerWidgetConfig = widgetSettings?.optJSONObject("prayerWidget")
                if (prayerWidgetConfig != null) {
                    themePref = prayerWidgetConfig.optString("theme", "auto")
                    opacityVal = prayerWidgetConfig.optInt("opacity", 100)
                }

                val isRoseGold = json.optString("goldTheme", "gold_24k") == "rose_gold"
                val isDark = resolveIsDark(context, themePref, json)
                applyTheme(views, isDark, opacityVal, isRoseGold, context)

                val cityName = json.optString("cityName", "Wal-Asr")
                val hijriDate = json.optString("hijriDate", "")

                // Dynamically compute current next prayer & countdown based on real time
                val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)
                val nextName = dynamicState.activeName
                val nextKey = dynamicState.activeKey
                val nextCountdown = dynamicState.countdownText

                views.setTextViewText(R.id.widget_location, cityName)
                views.setTextViewText(R.id.widget_hijri, hijriDate)
                views.setTextViewText(R.id.widget_next_label, dynamicState.activeHeader)
                views.setTextViewText(R.id.widget_next_name, nextName)
                views.setTextViewText(R.id.widget_next_countdown, nextCountdown)

                // Schedule next alarm so widgets stay in sync
                PrayerWidgetUpdater.scheduleNextAlarm(context, dynamicState.millisUntilNext)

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

                val labels = json.optJSONObject("prayerLabels")
                if (labels != null) {
                    views.setTextViewText(R.id.name_fajr, labels.optString("fajr", "Fajr"))
                    views.setTextViewText(R.id.name_sunrise, labels.optString("sunrise", "Chourouq"))
                    views.setTextViewText(R.id.name_dhuhr, labels.optString("dhuhr", "Dhouhr"))
                    views.setTextViewText(R.id.name_asr, labels.optString("asr", "Asr"))
                    views.setTextViewText(R.id.name_maghrib, labels.optString("maghrib", "Maghrib"))
                    views.setTextViewText(R.id.name_isha, labels.optString("isha", "Icha"))
                }

                // Highlight active cell vs inactive cells with exact palette
                val cells = mapOf(
                    "fajr" to Triple(R.id.cell_fajr, R.id.name_fajr, R.id.time_fajr),
                    "sunrise" to Triple(R.id.cell_sunrise, R.id.name_sunrise, R.id.time_sunrise),
                    "dhuhr" to Triple(R.id.cell_dhuhr, R.id.name_dhuhr, R.id.time_dhuhr),
                    "asr" to Triple(R.id.cell_asr, R.id.name_asr, R.id.time_asr),
                    "maghrib" to Triple(R.id.cell_maghrib, R.id.name_maghrib, R.id.time_maghrib),
                    "isha" to Triple(R.id.cell_isha, R.id.name_isha, R.id.time_isha)
                )

                val inactiveBg = if (isDark) {
                    getDrawableRes(context, "widget_badge_anthracite_dark", R.drawable.widget_badge_anthracite_dark)
                } else {
                    getDrawableRes(context, "widget_badge_anthracite_light", R.drawable.widget_badge_anthracite_light)
                }
                val activeBg = if (isDark) {
                    getDrawableRes(context, "widget_row_highlight_dark", R.drawable.widget_row_highlight_dark)
                } else if (isRoseGold) {
                    getDrawableRes(context, "widget_row_highlight_terracotta_light", R.drawable.widget_row_highlight_terracotta_light)
                } else {
                    getDrawableRes(context, "widget_row_highlight_light", R.drawable.widget_row_highlight_light)
                }
                val inactiveNameColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
                val inactiveTimeColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")

                for ((key, triple) in cells) {
                    val (cellId, nameId, timeId) = triple
                    if (key == nextKey) {
                        views.setInt(cellId, "setBackgroundResource", activeBg)
                        views.setTextColor(nameId, Color.WHITE)
                        views.setTextColor(timeId, Color.WHITE)
                    } else {
                        views.setInt(cellId, "setBackgroundResource", inactiveBg)
                        views.setTextColor(nameId, inactiveNameColor)
                        views.setTextColor(timeId, inactiveTimeColor)
                    }
                }

            } catch (e: Exception) {
                e.printStackTrace()
            }

            return views
        }

        private fun applyTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int, isRoseGold: Boolean = false, context: Context? = null) {
            // Card background & opacity
            val cardRes = if (isRoseGold) {
                if (isDark) {
                    if (context != null) getDrawableRes(context, "widget_card_rosegold_dark", R.drawable.widget_card_rosegold_dark) else R.drawable.widget_card_rosegold_dark
                } else {
                    if (context != null) getDrawableRes(context, "widget_card_rosegold_light", R.drawable.widget_card_rosegold_light) else R.drawable.widget_card_rosegold_light
                }
            } else {
                if (isDark) {
                    if (context != null) getDrawableRes(context, "widget_card_dark", R.drawable.widget_card_dark) else R.drawable.widget_card_dark
                } else {
                    if (context != null) getDrawableRes(context, "widget_card_light", R.drawable.widget_card_light) else R.drawable.widget_card_light
                }
            }
            views.setImageViewResource(R.id.widget_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_card, "setImageAlpha", alpha255)

            // Header colors
            val subColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
            val goldColor = if (isRoseGold) Color.parseColor("#D6A69D") else Color.parseColor("#CFAE68")
            views.setTextColor(R.id.widget_location, subColor)
            views.setTextColor(R.id.widget_refresh_btn, subColor)
            views.setTextColor(R.id.widget_hijri, goldColor)

            // Next Prayer Hero Strip background & texts
            val heroBgRes = if (isDark) {
                if (context != null) getDrawableRes(context, "widget_badge_emerald_dark", R.drawable.widget_badge_emerald_dark) else R.drawable.widget_badge_emerald_dark
            } else if (isRoseGold) {
                if (context != null) getDrawableRes(context, "widget_badge_terracotta_light", R.drawable.widget_badge_terracotta_light) else R.drawable.widget_badge_terracotta_light
            } else {
                if (context != null) getDrawableRes(context, "widget_badge_emerald_light", R.drawable.widget_badge_emerald_light) else R.drawable.widget_badge_emerald_light
            }
            views.setInt(R.id.widget_next_strip, "setBackgroundResource", heroBgRes)

            val heroLabelColor = if (isDark) Color.parseColor("#62B89A") else if (isRoseGold) Color.parseColor("#77433F") else Color.parseColor("#00798E")
            val heroNameColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val heroCountdownColor = if (isDark) Color.parseColor("#F2E7D2") else if (isRoseGold) Color.parseColor("#77433F") else Color.parseColor("#00798E")

            views.setTextColor(R.id.widget_next_label, heroLabelColor)
            views.setTextColor(R.id.widget_next_dot, heroLabelColor)
            views.setTextColor(R.id.widget_next_name, heroNameColor)
            views.setTextColor(R.id.widget_next_countdown, heroCountdownColor)
        }
    }
}
