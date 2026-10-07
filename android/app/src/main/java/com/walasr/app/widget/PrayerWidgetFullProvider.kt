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

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        PrayerWidgetSyncManager.register(context)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        PrayerWidgetSyncManager.register(context)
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

            // Refresh action (rafraîchit tous les widgets)
            val refreshIntent = Intent(context, PrayerWidgetProvider::class.java).apply {
                action = PrayerWidgetProvider.ACTION_REFRESH
            }
            val pendingRefresh = PendingIntent.getBroadcast(
                context,
                202,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_full_refresh_btn, pendingRefresh)
            views.setOnClickPendingIntent(R.id.widget_full_location_pill, pendingRefresh)
            views.setOnClickPendingIntent(R.id.widget_full_location, pendingRefresh)

            var themePref = "auto"
            var opacityVal = 100

            if (rawJson.isNullOrEmpty()) {
                val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref)
                applyTheme(views, isDark, opacityVal)
                views.setTextViewText(R.id.widget_full_location, "Grand Yoff")
                views.setTextViewText(R.id.widget_full_dates, "Wal-Asr")
                val initialWeatherBmp = LottieWidgetHelper.renderLottieBitmap(context, "clear-night", 220)
                if (initialWeatherBmp != null) {
                    views.setImageViewBitmap(R.id.widget_full_weather_icon, initialWeatherBmp)
                }
                views.setTextViewText(R.id.widget_full_temp, "--°")
                views.setTextViewText(R.id.widget_full_condition, "Ciel dégagé")
                views.setTextViewText(R.id.widget_full_feels_like, "")
                views.setTextViewText(R.id.widget_full_metric_humidity, "💧 --%")
                views.setTextViewText(R.id.widget_full_metric_wind, "💨 -- km/h")
                views.setTextViewText(R.id.widget_full_metric_visibility, "👁 -- km")
                views.setTextViewText(R.id.widget_full_metric_pressure, "⏲ 1013 hPa")
                views.setTextViewText(R.id.widget_full_metric_rain, "☂ 0%")
                views.setTextViewText(R.id.widget_full_metric_dew_point, "💧 Rosée --°")
                views.setTextViewText(R.id.widget_full_metric_soil_temp, "🌡️ Sol --°")
                views.setTextViewText(R.id.widget_full_metric_cloud_cover, "☁️ Nuages --%")
                views.setTextViewText(R.id.widget_full_next_label, "PROCHAINE PRIÈRE")
                views.setTextViewText(R.id.widget_full_next_name_fr, "Fajr")
                views.setTextViewText(R.id.widget_full_next_name_ar, "الفجر")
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
                val configFull = widgetSettings?.optJSONObject("prayerWidgetFull")
                val configMedium = widgetSettings?.optJSONObject("prayerWidget")

                if (configFull != null) {
                    themePref = configFull.optString("theme", "auto")
                    opacityVal = configFull.optInt("opacity", 100)
                } else if (configMedium != null) {
                    themePref = configMedium.optString("theme", "auto")
                    opacityVal = configMedium.optInt("opacity", 100)
                }

                val goldTheme = json.optString("goldTheme", "gold_24k")
                val isRoseGold = goldTheme == "rose_gold"
                val isCafe = goldTheme == "cafe" || goldTheme == "soft_pink"
                val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref, json)
                applyTheme(views, isDark, opacityVal, isRoseGold, isCafe, context)

                val cityName = json.optString("cityName", "Grand Yoff")
                val language = json.optString("language", "fr").lowercase()
                val widgetDates = json.optString("widgetDates", json.optString("hijriDate", ""))

                // 1. Header Pills (Localisation à gauche, Dates à droite)
                views.setTextViewText(R.id.widget_full_location, cityName)
                views.setTextViewText(R.id.widget_full_dates, widgetDates)

                // 2. Weather Section (Miroir exact de la carte météo de l'application)
                val weatherTemp = json.optString("weatherTemp", "28°")
                val weatherCondition = json.optString("weatherCondition", if (language == "ar") "صافٍ" else if (language == "en") "Clear" else "Ciel dégagé")
                val weatherFeelsLike = json.optString("weatherFeelsLike", if (language == "ar") "المحسوسة 33°" else if (language == "en") "Feels like 33°" else "Ressenti 33°")

                val weatherCode = json.optInt("weatherCode", 800)
                val isDay = json.optBoolean("isDay", false)
                val lottieWeatherName = LottieWidgetHelper.resolveWeatherLottieName(weatherCode, isDay)
                val weatherBmp = LottieWidgetHelper.renderLottieBitmap(context, lottieWeatherName, 220)
                    ?: LottieWidgetHelper.renderLottieBitmap(context, if (isDay) "clear-day" else "clear-night", 220)
                if (weatherBmp != null) {
                    views.setImageViewBitmap(R.id.widget_full_weather_icon, weatherBmp)
                }

                views.setTextViewText(R.id.widget_full_temp, weatherTemp)
                views.setTextViewText(R.id.widget_full_condition, weatherCondition)
                views.setTextViewText(R.id.widget_full_feels_like, weatherFeelsLike)

                val weatherMinMax = json.optString("weatherTodayMinMax", "")
                val displayMinMax = if (weatherMinMax.isNotEmpty()) {
                    weatherMinMax
                } else {
                    val minT = json.optInt("weatherMinTemp", 0)
                    val maxT = json.optInt("weatherMaxTemp", 0)
                    if (minT != 0 || maxT != 0) {
                        val prefix = if (language == "ar") "اليوم" else if (language == "en") "Today" else "Auj."
                        "$prefix $minT° / $maxT°"
                    } else {
                        ""
                    }
                }
                if (displayMinMax.isNotEmpty()) {
                    views.setTextViewText(R.id.widget_full_min_max, displayMinMax)
                    views.setViewVisibility(R.id.widget_full_min_max, android.view.View.VISIBLE)
                } else {
                    views.setViewVisibility(R.id.widget_full_min_max, android.view.View.GONE)
                }

                // 3. Pastilles Métriques Météo (Humidité, Vent, Visibilité, Pression, Précipitations)
                val humidityVal = json.optInt("weatherHumidity", 82)
                val windVal = json.optInt("weatherWind", 12)
                val visVal = json.optInt("weatherVisibility", 23)
                val pressureVal = json.optInt("weatherPressure", 1010)
                val rainVal = json.optInt("weatherPrecip", 5)

                views.setTextViewText(R.id.widget_full_metric_humidity, "💧 $humidityVal%")
                views.setTextViewText(R.id.widget_full_metric_wind, "💨 $windVal km/h")
                views.setTextViewText(R.id.widget_full_metric_visibility, "👁 $visVal km")
                views.setTextViewText(R.id.widget_full_metric_pressure, "⏲ $pressureVal hPa")
                views.setTextViewText(R.id.widget_full_metric_rain, "☂ $rainVal%")

                // 3b. Pastilles Métriques Thermiques & Ciel (Point de rosée, Sol 0 cm, Couverture nuageuse)
                val dewPointStr = json.optString("weatherDewPointStr", "💧 Rosée 24°")
                val soilTempStr = json.optString("weatherSoilTempStr", "🌡️ Sol 26°")
                val cloudCoverStr = json.optString("weatherCloudCoverStr", "☁️ Nuages 85%")

                views.setTextViewText(R.id.widget_full_metric_dew_point, dewPointStr)
                views.setTextViewText(R.id.widget_full_metric_soil_temp, soilTempStr)
                views.setTextViewText(R.id.widget_full_metric_cloud_cover, cloudCoverStr)

                // 4. Section Prochaine Prière (Miroir exact de PrayerHeroCard)
                val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)

                views.setTextViewText(R.id.widget_full_next_label, dynamicState.activeHeader)
                views.setTextViewText(R.id.widget_full_countdown, dynamicState.countdownText)

                val prayerNameFr = dynamicState.activeName
                val prayerNameAr = dynamicState.activeNameAr.ifEmpty { json.optString("nextPrayerNameAr", "") }

                views.setTextViewText(R.id.widget_full_next_name_fr, prayerNameFr)
                views.setTextViewText(R.id.widget_full_next_name_ar, prayerNameAr)
                views.setTextViewText(R.id.widget_full_next_time, dynamicState.activeTime)

                // Curseur de progression dynamique
                views.setProgressBar(R.id.widget_full_progress_bar_dark, 100, dynamicState.dynamicProgressPercent, false)
                views.setProgressBar(R.id.widget_full_progress_bar_light, 100, dynamicState.dynamicProgressPercent, false)
                views.setProgressBar(R.id.widget_full_progress_bar_terracotta_light, 100, dynamicState.dynamicProgressPercent, false)
                views.setProgressBar(R.id.widget_full_progress_bar_cafe_light, 100, dynamicState.dynamicProgressPercent, false)

                views.setTextViewText(R.id.widget_full_prev_prayer, dynamicState.previousPrayerSummary)
                views.setTextViewText(R.id.widget_full_progress_text, dynamicState.progressPercentText)

                // Schedule next alarm
                PrayerWidgetUpdater.scheduleNextAlarm(context, dynamicState.millisUntilNext)

            } catch (e: Exception) {
                e.printStackTrace()
            }

            return views
        }

        fun getDrawableRes(context: Context, name: String, fallback: Int): Int {
            val id = context.resources.getIdentifier(name, "drawable", context.packageName)
            return if (id != 0) id else fallback
        }

        private fun applyTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int, isRoseGold: Boolean = false, isCafe: Boolean = false, context: Context? = null) {
            val cardRes = if (isDark) {
                if (context != null) getDrawableRes(context, "widget_card_dark", R.drawable.widget_card_dark) else R.drawable.widget_card_dark
            } else {
                if (context != null) getDrawableRes(context, "widget_card_light", R.drawable.widget_card_light) else R.drawable.widget_card_light
            }
            views.setImageViewResource(R.id.widget_full_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_full_card, "setImageAlpha", alpha255)

            // Pastilles dorées du haut (Fond #0F4D44 en dark, #00798E, #7F1734 ou #6F4E37 en light, bordure dorée)
            val pillRes = if (isCafe) {
                if (isDark) {
                    if (context != null) getDrawableRes(context, "widget_pill_rosegold_dark", R.drawable.widget_pill_rosegold_dark) else R.drawable.widget_pill_rosegold_dark
                } else {
                    if (context != null) getDrawableRes(context, "widget_pill_cafe_light", R.drawable.widget_pill_cafe_light) else R.drawable.widget_pill_cafe_light
                }
            } else if (isRoseGold) {
                if (isDark) {
                    if (context != null) getDrawableRes(context, "widget_pill_rosegold_dark", R.drawable.widget_pill_rosegold_dark) else R.drawable.widget_pill_rosegold_dark
                } else {
                    if (context != null) getDrawableRes(context, "widget_pill_rosegold_light", R.drawable.widget_pill_rosegold_light) else R.drawable.widget_pill_rosegold_light
                }
            } else {
                if (isDark) {
                    if (context != null) getDrawableRes(context, "widget_pill_gold_dark", R.drawable.widget_pill_gold_dark) else R.drawable.widget_pill_gold_dark
                } else {
                    if (context != null) getDrawableRes(context, "widget_pill_gold_light", R.drawable.widget_pill_gold_light) else R.drawable.widget_pill_gold_light
                }
            }
            views.setInt(R.id.widget_full_location_pill, "setBackgroundResource", pillRes)
            views.setInt(R.id.widget_full_dates_pill, "setBackgroundResource", pillRes)

            // Pastilles métriques
            val metricPillRes = if (isDark) {
                if (context != null) getDrawableRes(context, "widget_metric_pill_dark", R.drawable.widget_metric_pill_dark) else R.drawable.widget_metric_pill_dark
            } else {
                if (context != null) getDrawableRes(context, "widget_metric_pill_light", R.drawable.widget_metric_pill_light) else R.drawable.widget_metric_pill_light
            }
            views.setInt(R.id.widget_full_metric_humidity, "setBackgroundResource", metricPillRes)
            views.setInt(R.id.widget_full_metric_wind, "setBackgroundResource", metricPillRes)
            views.setInt(R.id.widget_full_metric_visibility, "setBackgroundResource", metricPillRes)
            views.setInt(R.id.widget_full_metric_pressure, "setBackgroundResource", metricPillRes)
            views.setInt(R.id.widget_full_metric_rain, "setBackgroundResource", metricPillRes)
            views.setInt(R.id.widget_full_metric_dew_point, "setBackgroundResource", metricPillRes)
            views.setInt(R.id.widget_full_metric_soil_temp, "setBackgroundResource", metricPillRes)
            views.setInt(R.id.widget_full_metric_cloud_cover, "setBackgroundResource", metricPillRes)

            // Tokens de couleurs officiels Wal-Asr (ThemeContext / CHARTE_GRAPHIQUE.md)
            val primaryTextColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val emeraldColor = if (isDark) Color.parseColor("#46A081") else if (isCafe) Color.parseColor("#6F4E37") else if (isRoseGold) Color.parseColor("#7F1734") else Color.parseColor("#00798E")
            val cyanColor = if (isDark) Color.parseColor("#38BDF8") else Color.parseColor("#0284C7")
            val goldColor = Color.parseColor("#CFAE68")
            val mutedTextColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
            val subMutedColor = if (isDark) Color.parseColor("#8E887E") else Color.parseColor("#6B6660")
            val dividerColor = if (isDark) Color.parseColor("#2E323B") else Color.parseColor("#EDE8DF")
            val pillTextColor = Color.parseColor("#F2E7D2") // Toujours Crème sur fond émeraude/bleu/bordeaux

            // Top Header
            views.setTextColor(R.id.widget_full_location, pillTextColor)
            views.setTextColor(R.id.widget_full_refresh_btn, pillTextColor)
            views.setTextColor(R.id.widget_full_dates, pillTextColor)

            // Weather Section
            views.setTextColor(R.id.widget_full_temp, primaryTextColor)
            views.setTextColor(R.id.widget_full_condition, cyanColor)
            views.setTextColor(R.id.widget_full_feels_like, subMutedColor)
            views.setTextColor(R.id.widget_full_min_max, subMutedColor)

            // Weather Metric Pills
            views.setTextColor(R.id.widget_full_metric_humidity, mutedTextColor)
            views.setTextColor(R.id.widget_full_metric_wind, mutedTextColor)
            views.setTextColor(R.id.widget_full_metric_visibility, mutedTextColor)
            views.setTextColor(R.id.widget_full_metric_pressure, mutedTextColor)
            views.setTextColor(R.id.widget_full_metric_rain, mutedTextColor)
            views.setTextColor(R.id.widget_full_metric_dew_point, mutedTextColor)
            views.setTextColor(R.id.widget_full_metric_soil_temp, mutedTextColor)
            views.setTextColor(R.id.widget_full_metric_cloud_cover, mutedTextColor)

            views.setInt(R.id.widget_full_divider, "setColorFilter", dividerColor)

            // Next Prayer Section
            views.setTextColor(R.id.widget_full_next_label, subMutedColor)
            views.setTextColor(R.id.widget_full_countdown, goldColor)
            views.setTextColor(R.id.widget_full_next_name_fr, primaryTextColor)
            views.setTextColor(R.id.widget_full_next_name_ar, emeraldColor)
            views.setTextColor(R.id.widget_full_next_time, emeraldColor)

            views.setTextColor(R.id.widget_full_prev_prayer, subMutedColor)
            views.setTextColor(R.id.widget_full_progress_text, subMutedColor)

            // Curseur de progression selon le thème
            if (isDark) {
                views.setViewVisibility(R.id.widget_full_progress_bar_dark, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_full_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_terracotta_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_cafe_light, android.view.View.GONE)
            } else if (isCafe) {
                views.setViewVisibility(R.id.widget_full_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_terracotta_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_cafe_light, android.view.View.VISIBLE)
            } else if (isRoseGold) {
                views.setViewVisibility(R.id.widget_full_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_terracotta_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_full_progress_bar_cafe_light, android.view.View.GONE)
            } else {
                views.setViewVisibility(R.id.widget_full_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_full_progress_bar_terracotta_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_cafe_light, android.view.View.GONE)
            }
        }
    }
}
