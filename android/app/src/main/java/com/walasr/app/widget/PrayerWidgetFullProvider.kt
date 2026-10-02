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
                views.setTextViewText(R.id.widget_full_dates, "")
                views.setImageViewResource(R.id.widget_full_weather_icon, R.drawable.ic_weather_clear_day)
                views.setTextViewText(R.id.widget_full_temp, "--°")
                views.setTextViewText(R.id.widget_full_condition, "Wal-Asr")
                views.setTextViewText(R.id.widget_full_feels_like, "")
                views.setTextViewText(R.id.widget_full_weather_metrics, "")
                views.setTextViewText(R.id.widget_full_sun, "")
                views.setTextViewText(R.id.widget_full_moon, "")
                views.setTextViewText(R.id.widget_full_sky_obs, "")
                views.setTextViewText(R.id.widget_full_next_label, "PROCHAINE PRIÈRE")
                views.setTextViewText(R.id.widget_full_next_name, "Wal-Asr")
                views.setTextViewText(R.id.widget_full_next_time, "--:--")
                views.setTextViewText(R.id.widget_full_countdown, "Ouvrir l'application")
                views.setTextViewText(R.id.widget_full_prev_prayer, "")
                views.setTextViewText(R.id.widget_full_progress_text, "")
                views.setProgressBar(R.id.widget_full_progress_bar_dark, 100, 0, false)
                views.setProgressBar(R.id.widget_full_progress_bar_light, 100, 0, false)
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
                val widgetDates = json.optString("widgetDates", json.optString("hijriDate", ""))

                views.setTextViewText(R.id.widget_full_location, cityName)
                views.setTextViewText(R.id.widget_full_dates, widgetDates)

                // 1. Weather Data & Official Lottie Weather Icon
                val weatherTemp = json.optString("weatherTemp", "26°")
                val weatherCondition = json.optString("weatherCondition", if (language == "ar") "صافٍ" else if (language == "en") "Clear" else "Dégagé")
                val weatherFeelsLike = json.optString("weatherFeelsLike", if (language == "ar") "المحسوسة 26°" else if (language == "en") "Feels like 26°" else "Ressenti 26°")
                val weatherMetrics = json.optString("weatherMetrics", "💧 80%  •  💨 5 km/h")

                val weatherCode = json.optInt("weatherCode", 800)
                val isDay = json.optBoolean("isDay", true)
                val lottieWeatherName = LottieWidgetHelper.resolveWeatherLottieName(weatherCode, isDay)
                val weatherBmp = LottieWidgetHelper.renderLottieBitmap(context, lottieWeatherName, 120)
                if (weatherBmp != null) {
                    views.setImageViewBitmap(R.id.widget_full_weather_icon, weatherBmp)
                } else {
                    views.setImageViewResource(R.id.widget_full_weather_icon, getWeatherIconRes(json.optString("weatherIcon", "clear_day")))
                }

                views.setTextViewText(R.id.widget_full_temp, weatherTemp)
                views.setTextViewText(R.id.widget_full_condition, weatherCondition)
                views.setTextViewText(R.id.widget_full_feels_like, weatherFeelsLike)
                views.setTextViewText(R.id.widget_full_weather_metrics, weatherMetrics)

                // 2. Ephemeris Data with Lottie Sun & Moon Icons
                val sunText = json.optString("ephemSunClean", json.optString("ephemSun", "06:59  •  18:58").removePrefix("☀️ "))
                val moonText = json.optString("ephemMoonClean", json.optString("ephemMoon", "61% illuminée").removePrefix("🌙 "))
                val skyObsText = json.optString("ephemSky", "")

                val sunBmp = LottieWidgetHelper.renderLottieBitmap(context, "sunrise", 48)
                if (sunBmp != null) {
                    views.setImageViewBitmap(R.id.widget_full_sun_icon, sunBmp)
                }

                val moonBmp = LottieWidgetHelper.renderLottieBitmap(context, "moonrise", 48)
                if (moonBmp != null) {
                    views.setImageViewBitmap(R.id.widget_full_moon_icon, moonBmp)
                }

                views.setTextViewText(R.id.widget_full_sun, sunText)
                views.setTextViewText(R.id.widget_full_moon, moonText)
                views.setTextViewText(R.id.widget_full_sky_obs, skyObsText)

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
                views.setProgressBar(R.id.widget_full_progress_bar_dark, 100, progressPercent, false)
                views.setProgressBar(R.id.widget_full_progress_bar_light, 100, progressPercent, false)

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

        private fun getWeatherIconRes(iconKey: String?): Int {
            return when (iconKey) {
                "clear_day" -> R.drawable.ic_weather_clear_day
                "clear_night" -> R.drawable.ic_weather_clear_night
                "partly_cloudy_day" -> R.drawable.ic_weather_partly_cloudy_day
                "partly_cloudy_night" -> R.drawable.ic_weather_partly_cloudy_night
                "overcast", "cloudy" -> R.drawable.ic_weather_overcast
                "rain" -> R.drawable.ic_weather_rain
                "drizzle" -> R.drawable.ic_weather_drizzle
                "thunderstorm" -> R.drawable.ic_weather_thunderstorm
                "fog" -> R.drawable.ic_weather_fog
                "dust" -> R.drawable.ic_weather_dust
                "snow" -> R.drawable.ic_weather_snow
                else -> R.drawable.ic_weather_clear_day
            }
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

            // Official Wal-Asr Palette Tokens (DarkColors / LightColors)
            val primaryTextColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val emeraldColor = if (isDark) Color.parseColor("#46A081") else Color.parseColor("#00798E")
            val goldColor = Color.parseColor("#CFAE68") // WALASR_GOLD_PALETTE.radiant in BOTH modes
            val mutedTextColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
            val subMutedColor = if (isDark) Color.parseColor("#8E887E") else Color.parseColor("#6B6660")
            val dividerColor = if (isDark) Color.parseColor("#2E323B") else Color.parseColor("#EDE8DF")

            // Top section colors
            views.setTextColor(R.id.widget_full_location, goldColor)
            views.setTextColor(R.id.widget_full_refresh_btn, subMutedColor)
            views.setTextColor(R.id.widget_full_dates, mutedTextColor)

            views.setTextColor(R.id.widget_full_temp, primaryTextColor)
            views.setTextColor(R.id.widget_full_condition, emeraldColor)
            views.setTextColor(R.id.widget_full_feels_like, mutedTextColor)
            views.setTextColor(R.id.widget_full_weather_metrics, mutedTextColor)

            views.setTextColor(R.id.widget_full_sun, primaryTextColor)
            views.setTextColor(R.id.widget_full_moon, mutedTextColor)
            views.setTextColor(R.id.widget_full_sky_obs, subMutedColor)

            views.setInt(R.id.widget_full_divider, "setColorFilter", dividerColor)

            // Bottom section colors
            views.setTextColor(R.id.widget_full_next_label, emeraldColor)
            views.setTextColor(R.id.widget_full_countdown, goldColor)
            views.setTextColor(R.id.widget_full_next_name, primaryTextColor)
            views.setTextColor(R.id.widget_full_next_time, emeraldColor)

            views.setTextColor(R.id.widget_full_prev_prayer, subMutedColor)
            views.setTextColor(R.id.widget_full_progress_text, subMutedColor)

            // Dynamic progress bar theme
            if (isDark) {
                views.setViewVisibility(R.id.widget_full_progress_bar_dark, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_full_progress_bar_light, android.view.View.GONE)
            } else {
                views.setViewVisibility(R.id.widget_full_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_light, android.view.View.VISIBLE)
            }
        }
    }
}
