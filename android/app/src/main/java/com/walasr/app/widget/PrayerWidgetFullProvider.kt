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

class PrayerWidgetFullProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        val views = buildViews(context)
        for (appWidgetId in appWidgetIds) {
            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH ||
            intent.action == PrayerWidgetProvider.ACTION_REFRESH ||
            intent.action == Intent.ACTION_USER_PRESENT ||
            intent.action == Intent.ACTION_BOOT_COMPLETED ||
            intent.action == Intent.ACTION_TIMEZONE_CHANGED ||
            intent.action == Intent.ACTION_TIME_CHANGED ||
            intent.action == Intent.ACTION_DATE_CHANGED
        ) {
            requestUpdate(context)
        }
    }

    companion object {
        const val ACTION_REFRESH = "com.walasr.app.widget.ACTION_REFRESH_FULL"

        fun requestUpdate(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val cn = ComponentName(context, PrayerWidgetFullProvider::class.java)
            val ids = mgr.getAppWidgetIds(cn)
            if (ids.isNotEmpty()) {
                val views = buildViews(context)
                for (id in ids) {
                    mgr.updateAppWidget(id, views)
                }
            }
        }

        fun buildViews(context: Context): RemoteViews {
            val views = RemoteViews(context.packageName, R.layout.prayer_widget_full)
            val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            val rawJson = prefs.getString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, null)

            // Click to launch the application
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingLaunch = PendingIntent.getActivity(
                context,
                201,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_full_shell, pendingLaunch)

            // Refresh action
            val refreshIntent = Intent(context, PrayerWidgetFullProvider::class.java).apply {
                action = ACTION_REFRESH
            }
            val pendingRefresh = PendingIntent.getBroadcast(
                context,
                202,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_full_refresh_btn, pendingRefresh)

            var themePref = "auto"
            var opacityVal = 100

            if (rawJson.isNullOrEmpty()) {
                val isDark = resolveIsDark(context, themePref)
                applyTheme(views, isDark, opacityVal)
                views.setTextViewText(R.id.widget_full_location, "Wal-Asr")
                views.setTextViewText(R.id.widget_full_temp, "--°")
                views.setTextViewText(R.id.widget_full_condition, "Wal-Asr")
                views.setTextViewText(R.id.widget_full_feels_like, "")
                views.setTextViewText(R.id.widget_full_weather_metrics, "")
                views.setTextViewText(R.id.widget_full_sun, "")
                views.setTextViewText(R.id.widget_full_moon, "")
                views.setTextViewText(R.id.widget_full_next_label, "PROCHAINE PRIÈRE")
                views.setTextViewText(R.id.widget_full_next_name, "Wal-Asr")
                views.setTextViewText(R.id.widget_full_next_time, "--:--")
                views.setTextViewText(R.id.widget_full_countdown, "Ouvrir l'application")
                views.setTextViewText(R.id.widget_full_prev_prayer, "")
                views.setTextViewText(R.id.widget_full_progress_text, "")
                views.setProgressBar(R.id.widget_full_progress_bar, 100, 0, false)
                return views
            }

            try {
                val json = JSONObject(rawJson)

                val widgetSettings = json.optJSONObject("widgetSettings")
                val config = widgetSettings?.optJSONObject("prayerWidgetFull")
                    ?: widgetSettings?.optJSONObject("prayerWidget")
                if (config != null) {
                    themePref = config.optString("theme", "auto")
                    opacityVal = config.optInt("opacity", 100)
                }

                val isDark = resolveIsDark(context, themePref)
                applyTheme(views, isDark, opacityVal)

                val cityName = json.optString("cityName", "Wal-Asr")
                val language = json.optString("language", "fr").lowercase()

                views.setTextViewText(R.id.widget_full_location, cityName)

                // 1. Weather Data
                val weatherTemp = json.optString("weatherTemp", "26°")
                val weatherCondition = json.optString("weatherCondition", if (language == "ar") "صافٍ" else if (language == "en") "Clear" else "Dégagé")
                val weatherFeelsLike = json.optString("weatherFeelsLike", if (language == "ar") "المحسوسة 26°" else if (language == "en") "Feels like 26°" else "Ressenti 26°")
                val weatherMetrics = json.optString("weatherMetrics", "💧 80%  •  💨 5 km/h")

                views.setTextViewText(R.id.widget_full_temp, weatherTemp)
                views.setTextViewText(R.id.widget_full_condition, weatherCondition)
                views.setTextViewText(R.id.widget_full_feels_like, weatherFeelsLike)
                views.setTextViewText(R.id.widget_full_weather_metrics, weatherMetrics)

                // 2. Ephemeris Data
                val sunText = json.optString("ephemSun", "☀️ 06:59  •  18:58")
                val moonText = json.optString("ephemMoon", "🌙 67% illuminée")
                views.setTextViewText(R.id.widget_full_sun, sunText)
                views.setTextViewText(R.id.widget_full_moon, moonText)

                // 3. Next Prayer State & Dynamic Progress
                val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)

                val nextPrayerHeader = dynamicState.activeHeader
                views.setTextViewText(R.id.widget_full_next_label, nextPrayerHeader)

                // Bilingual prayer name (dynamically computed in sync with dynamicState)
                val nextPrayerName = dynamicState.activeNameBilingual.ifEmpty { dynamicState.activeName }
                views.setTextViewText(R.id.widget_full_next_name, nextPrayerName)
                views.setTextViewText(R.id.widget_full_next_time, dynamicState.activeTime)
                views.setTextViewText(R.id.widget_full_countdown, dynamicState.countdownText)

                // Progress Bar and Elapsed details
                val progressPercent = json.optInt("progressPercent", 50).coerceIn(0, 100)
                views.setProgressBar(R.id.widget_full_progress_bar, 100, progressPercent, false)

                val prevPrayerSummary = json.optString("previousPrayerSummary",
                    if (language == "ar") "السابقة" else if (language == "en") "Previous" else "Précédente")
                val progressText = json.optString("progressPercentText", "$progressPercent% écoulé")

                views.setTextViewText(R.id.widget_full_prev_prayer, prevPrayerSummary)
                views.setTextViewText(R.id.widget_full_progress_text, progressText)

                // Schedule next alarm
                PrayerWidgetUpdater.scheduleNextAlarm(context, dynamicState.millisUntilNext)

            } catch (e: Exception) {
                e.printStackTrace()
            }

            return views
        }

        private fun resolveIsDark(context: Context, themePref: String): Boolean {
            return when (themePref.lowercase()) {
                "dark" -> true
                "light" -> false
                else -> {
                    val nightModeFlags = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
                    nightModeFlags == Configuration.UI_MODE_NIGHT_YES
                }
            }
        }

        private fun applyTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int) {
            val cardRes = if (isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light
            views.setImageViewResource(R.id.widget_full_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_full_card, "setImageAlpha", alpha255)

            // Brand Charter Colors
            val primaryTextColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val emeraldColor = if (isDark) Color.parseColor("#46A081") else Color.parseColor("#1F5F4A")
            val goldColor = if (isDark) Color.parseColor("#CFAE68") else Color.parseColor("#B18336")
            val mutedTextColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
            val subMutedColor = if (isDark) Color.parseColor("#A1A7B4") else Color.parseColor("#64748B")
            val dividerColor = if (isDark) Color.parseColor("#262A32") else Color.parseColor("#E2E8F0")

            // Top section colors
            views.setTextColor(R.id.widget_full_temp, primaryTextColor)
            views.setTextColor(R.id.widget_full_condition, emeraldColor)
            views.setTextColor(R.id.widget_full_feels_like, mutedTextColor)
            views.setTextColor(R.id.widget_full_weather_metrics, mutedTextColor)

            views.setTextColor(R.id.widget_full_location, goldColor)
            views.setTextColor(R.id.widget_full_refresh_btn, subMutedColor)
            views.setTextColor(R.id.widget_full_sun, primaryTextColor)
            views.setTextColor(R.id.widget_full_moon, mutedTextColor)

            views.setInt(R.id.widget_full_divider, "setColorFilter", dividerColor)

            // Bottom section colors
            views.setTextColor(R.id.widget_full_next_label, emeraldColor)
            views.setTextColor(R.id.widget_full_countdown, goldColor)
            views.setTextColor(R.id.widget_full_next_name, primaryTextColor)
            views.setTextColor(R.id.widget_full_next_time, emeraldColor)

            views.setTextColor(R.id.widget_full_prev_prayer, subMutedColor)
            views.setTextColor(R.id.widget_full_progress_text, subMutedColor)
        }
    }
}
