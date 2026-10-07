package com.walasr.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import android.widget.RemoteViews
import com.walasr.app.MainActivity
import com.walasr.app.R
import org.json.JSONObject
import java.util.Calendar

/**
 * PrayerWidgetDashboardProvider — Wal-Asr Dashboard
 *
 * Grand Dashboard complet combinant :
 *  1. Bannière céleste dynamique en temps réel (ciel astronomique, soleil, lune, dunes, mosquée)
 *  2. Pastilles métriques atmosphériques en 2 lignes (Humidité, Vent, Visibilité, Pression, Pluie, Rosée, Sol, Nuages)
 *  3. Prochaine prière en bandeau vert émeraude avec compte à rebours et barre de progression continue
 *  4. Grille des 6 horaires canoniques avec mise en avant de la prière active
 *  5. Éphémérides Soleil (Lever / Coucher) et Lune (Phase réelle affichée via photo NASA / géométrie Falak & illumination)
 */
class PrayerWidgetDashboardProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        val density = context.resources.displayMetrics.density
        for (appWidgetId in appWidgetIds) {
            val options = appWidgetManager.getAppWidgetOptions(appWidgetId)
            val minWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 280)
            val maxHeightDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 340)
            val targetW = (minWidthDp * density).toInt().coerceIn(400, 1400)
            val targetH = ((maxHeightDp * 0.45f) * density).toInt().coerceIn(200, 500)
            val views = buildViews(context, targetW, targetH)
            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: android.os.Bundle
    ) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions)
        val density = context.resources.displayMetrics.density
        val minWidthDp = newOptions.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 280)
        val maxHeightDp = newOptions.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 340)
        val targetW = (minWidthDp * density).toInt().coerceIn(400, 1400)
        val targetH = ((maxHeightDp * 0.45f) * density).toInt().coerceIn(200, 500)
        val views = buildViews(context, targetW, targetH)
        appWidgetManager.updateAppWidget(appWidgetId, views)
    }

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        PrayerWidgetSyncManager.register(context)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        PrayerWidgetSyncManager.register(context)
        if (intent.action == ACTION_REFRESH ||
            intent.action == ACTION_REFRESH_DASHBOARD ||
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
        const val ACTION_REFRESH_DASHBOARD = "com.walasr.app.widget.ACTION_REFRESH_DASHBOARD"
        const val ACTION_REFRESH = "com.walasr.app.widget.ACTION_REFRESH"

        fun requestUpdate(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val cn = ComponentName(context, PrayerWidgetDashboardProvider::class.java)
            val ids = mgr.getAppWidgetIds(cn)
            val density = context.resources.displayMetrics.density
            if (ids.isNotEmpty()) {
                for (id in ids) {
                    val options = mgr.getAppWidgetOptions(id)
                    val minWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 280)
                    val maxHeightDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 340)
                    val targetW = (minWidthDp * density).toInt().coerceIn(400, 1400)
                    val targetH = ((maxHeightDp * 0.45f) * density).toInt().coerceIn(200, 500)
                    val views = buildViews(context, targetW, targetH)
                    mgr.updateAppWidget(id, views)
                }
            }
        }

        fun buildViews(context: Context, targetWidth: Int = 800, targetHeight: Int = 360): RemoteViews {
            val views = RemoteViews(context.packageName, R.layout.prayer_widget_dashboard)
            val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            val rawJson = prefs.getString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, null)

            // 1. Clic global : ouvre l'application
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingLaunch = PendingIntent.getActivity(
                context,
                901,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_dashboard_shell, pendingLaunch)

            // 2. Action de rafraîchissement manuel via le bouton ↻ et le pill de localisation
            val refreshIntent = Intent(context, PrayerWidgetProvider::class.java).apply {
                action = PrayerWidgetProvider.ACTION_REFRESH
            }
            val pendingRefresh = PendingIntent.getBroadcast(
                context,
                902,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_dashboard_refresh_btn, pendingRefresh)
            views.setOnClickPendingIntent(R.id.widget_dashboard_location_pill, pendingRefresh)
            views.setOnClickPendingIntent(R.id.widget_dashboard_location, pendingRefresh)

            var themePref = "auto"
            var opacityVal = 100
            var nextAlarmDelay = 15 * 60_000L

            val now = Calendar.getInstance()

            try {
                if (!rawJson.isNullOrEmpty()) {
                    val json = JSONObject(rawJson)

                    val widgetSettings = json.optJSONObject("widgetSettings")
                    val configDashboard = widgetSettings?.optJSONObject("prayerWidgetDashboard")
                    val configCelestial = widgetSettings?.optJSONObject("prayerWidgetCelestial")
                    val configFull = widgetSettings?.optJSONObject("prayerWidgetFull")
                    val configMedium = widgetSettings?.optJSONObject("prayerWidget")

                    themePref = configDashboard?.optString("theme", "auto")
                        ?: configCelestial?.optString("theme", "auto")
                        ?: configFull?.optString("theme", "auto")
                        ?: configMedium?.optString("theme", "auto") ?: "auto"

                    opacityVal = configDashboard?.optInt("opacity", 100)
                        ?: configCelestial?.optInt("opacity", 100)
                        ?: configFull?.optInt("opacity", 100)
                        ?: configMedium?.optInt("opacity", 100) ?: 100

                    val goldTheme = json.optString("goldTheme", "gold_24k")
                    val isRoseGold = goldTheme == "rose_gold"
                    val isCafe = goldTheme == "cafe" || goldTheme == "soft_pink"
                    val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref, json)
                    applyCardTheme(views, isDark, opacityVal, isRoseGold, isCafe)

                    val cityName = json.optString("cityName", "Dakar")
                    val widgetDates = json.optString("widgetDates", json.optString("hijriDate", "—"))
                    val language = json.optString("language", "fr").lowercase()

                    views.setTextViewText(R.id.widget_dashboard_location, cityName)
                    views.setTextViewText(R.id.widget_dashboard_dates, widgetDates)

                    // 3. Bannière Céleste Dynamique (Capture 1)
                    val astronomyJson = json.optJSONObject("astronomy")
                    val computedSunAlt = BannerWidgetRenderer.computeSunAltitude(now, json)
                    val sunAlt = computedSunAlt
                    val isNight = sunAlt < -6f

                    val bannerBitmap = BannerWidgetRenderer.renderBannerBitmap(
                        context = context,
                        targetWidth = targetWidth,
                        targetHeight = targetHeight,
                        sunAlt = sunAlt,
                        isNight = isNight,
                        astronomyJson = astronomyJson,
                        json = json
                    )
                    views.setImageViewBitmap(R.id.widget_dashboard_banner, bannerBitmap)

                    // 4. Météo sur la bannière
                    val weatherTemp = json.optString("weatherTemp", "")
                    val weatherCondition = json.optString("weatherCondition", "")
                    val weatherFeelsLike = json.optString("weatherFeelsLike", "")
                    val weatherMinMax = json.optString("weatherTodayMinMax", "")

                    views.setTextViewText(R.id.widget_dashboard_temp, if (weatherTemp.isNotEmpty()) weatherTemp else "—°")
                    views.setTextViewText(R.id.widget_dashboard_condition, weatherCondition)
                    views.setTextViewText(R.id.widget_dashboard_feels_like, weatherFeelsLike)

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
                        views.setTextViewText(R.id.widget_dashboard_min_max, displayMinMax)
                        views.setViewVisibility(R.id.widget_dashboard_min_max, android.view.View.VISIBLE)
                    } else {
                        views.setViewVisibility(R.id.widget_dashboard_min_max, android.view.View.GONE)
                    }

                    val weatherCode = json.optInt("weatherCode", 800)
                    val isDayWeather = json.optBoolean("isDay", !isNight)
                    val lottieWeatherName = LottieWidgetHelper.resolveWeatherLottieName(weatherCode, isDayWeather)
                    val weatherBmp = LottieWidgetHelper.renderLottieBitmap(context, lottieWeatherName, 180)
                        ?: LottieWidgetHelper.renderLottieBitmap(context, if (isDayWeather) "clear-day" else "clear-night", 180)
                    if (weatherBmp != null) {
                        views.setImageViewBitmap(R.id.widget_dashboard_weather_icon, weatherBmp)
                    }

                    // 5. Pastilles Métriques Atmosphériques (Capture 2 — juste après la bannière)
                    val humidityVal = json.optInt("weatherHumidity", 75)
                    val windVal = json.optInt("weatherWind", 11)
                    val visVal = json.optInt("weatherVisibility", 20)
                    val pressureVal = json.optInt("weatherPressure", 1009)
                    val rainVal = json.optInt("weatherPrecip", 95)

                    views.setTextViewText(R.id.widget_dashboard_metric_humidity, "💧 $humidityVal%")
                    views.setTextViewText(R.id.widget_dashboard_metric_wind, "💨 $windVal km/h")
                    views.setTextViewText(R.id.widget_dashboard_metric_visibility, "👁 $visVal km")
                    views.setTextViewText(R.id.widget_dashboard_metric_pressure, "⏱ $pressureVal hPa")
                    views.setTextViewText(R.id.widget_dashboard_metric_rain, "☂ $rainVal%")

                    val dewPointStr = json.optString("weatherDewPointStr", "💧 Rosée 23°")
                    val soilTempStr = json.optString("weatherSoilTempStr", "🌡️ Sol 32°")
                    val cloudCoverStr = json.optString("weatherCloudCoverStr", "☁️ Nuages 43%")

                    views.setTextViewText(R.id.widget_dashboard_metric_dew_point, dewPointStr)
                    views.setTextViewText(R.id.widget_dashboard_metric_soil_temp, soilTempStr)
                    views.setTextViewText(R.id.widget_dashboard_metric_cloud_cover, cloudCoverStr)

                    // 6. Prochaine Prière & Curseur de progression (Capture 1)
                    val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)
                    nextAlarmDelay = dynamicState.millisUntilNext

                    views.setTextViewText(R.id.widget_dashboard_next_label, dynamicState.activeHeader)
                    views.setTextViewText(R.id.widget_dashboard_next_name, dynamicState.activeName)
                    views.setTextViewText(R.id.widget_dashboard_next_time, dynamicState.activeTime)
                    views.setTextViewText(R.id.widget_dashboard_countdown, dynamicState.countdownText)

                    views.setProgressBar(R.id.widget_dashboard_progress_bar_dark, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_dashboard_progress_bar_light, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_dashboard_progress_bar_terracotta_light, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_dashboard_progress_bar_cafe_light, 100, dynamicState.dynamicProgressPercent, false)
                    views.setTextViewText(R.id.widget_dashboard_progress_sub, dynamicState.previousPrayerSummary)
                    views.setTextViewText(R.id.widget_dashboard_progress_percent, dynamicState.progressPercentText)

                    // 7. Grille des 6 Prières avec mise en avant de la prière active (Capture 1)
                    val times = json.optJSONObject("times")
                    views.setTextViewText(R.id.time_dashboard_fajr, times?.optString("fajr", "--:--") ?: "--:--")
                    views.setTextViewText(R.id.time_dashboard_sunrise, times?.optString("sunrise", "--:--") ?: "--:--")
                    views.setTextViewText(R.id.time_dashboard_dhuhr, times?.optString("dhuhr", "--:--") ?: "--:--")
                    views.setTextViewText(R.id.time_dashboard_asr, times?.optString("asr", "--:--") ?: "--:--")
                    views.setTextViewText(R.id.time_dashboard_maghrib, times?.optString("maghrib", "--:--") ?: "--:--")
                    views.setTextViewText(R.id.time_dashboard_isha, times?.optString("isha", "--:--") ?: "--:--")

                    val labels = json.optJSONObject("prayerLabels")
                    if (labels != null) {
                        views.setTextViewText(R.id.name_dashboard_fajr, labels.optString("fajr", "Fajr"))
                        views.setTextViewText(R.id.name_dashboard_sunrise, labels.optString("sunrise", "Chourouq"))
                        views.setTextViewText(R.id.name_dashboard_dhuhr, labels.optString("dhuhr", "Dhouhr"))
                        views.setTextViewText(R.id.name_dashboard_asr, labels.optString("asr", "Asr"))
                        views.setTextViewText(R.id.name_dashboard_maghrib, labels.optString("maghrib", "Maghrib"))
                        views.setTextViewText(R.id.name_dashboard_isha, labels.optString("isha", "Icha"))
                    }

                    highlightActivePrayerCell(views, dynamicState.activeKey, isDark, isRoseGold, isCafe)

                    // 8. Éphémérides Soleil & Lune (Capture 3 — avec vraie phase lunaire photographique)
                    val sunRiseTime = json.optString("ephemSunriseTime", times?.optString("sunrise", "06:59") ?: "06:59")
                    val sunSetTime = json.optString("ephemSunsetTime", times?.optString("maghrib", "18:56") ?: "18:56")
                    views.setTextViewText(R.id.widget_dashboard_sun_rise_time, sunRiseTime)
                    views.setTextViewText(R.id.widget_dashboard_sun_set_time, sunSetTime)

                    val sunTitle = if (language == "ar") "الشمس" else if (language == "en") "Sun" else "Soleil"
                    val sunRiseLabel = if (language == "ar") "الشروق" else if (language == "en") "Rise" else "Lever"
                    val sunSetLabel = if (language == "ar") "الغروب" else if (language == "en") "Set" else "Coucher"
                    views.setTextViewText(R.id.widget_dashboard_sun_title, sunTitle)
                    views.setTextViewText(R.id.widget_dashboard_sun_rise_label, sunRiseLabel)
                    views.setTextViewText(R.id.widget_dashboard_sun_set_label, sunSetLabel)

                    // Carte Lune
                    val moonTitle = if (language == "ar") "القمر" else if (language == "en") "Moon" else "Lune"
                    val moonPhaseName = json.optString("moonPhaseName", if (language == "ar") "هلال متناقص" else if (language == "en") "Waning Crescent" else "Dernier croissant")
                    val moonIllumStr = json.optString("moonIllumStr", json.optString("ephemMoonClean", if (language == "ar") "٢٧٪ مضاءة" else "27% illuminée"))

                    views.setTextViewText(R.id.widget_dashboard_moon_title, moonTitle)
                    views.setTextViewText(R.id.widget_dashboard_moon_phase_name, moonPhaseName)
                    views.setTextViewText(R.id.widget_dashboard_moon_illum, moonIllumStr)

                    // Phase réelle de la Lune (calcul synodique NASA frame 1..236 & angle parallactique)
                    val moonFrameIndex = json.optInt("moonFrameIndex", 216)
                    val moonRotationDeg = json.optDouble("moonParallacticAngle", json.optDouble("moonRotationDeg", 0.0)).toFloat()
                    val moonFraction = json.optDouble("moonFraction", 0.27).toFloat()
                    val phaseAngle = json.optDouble("moonPhaseAngle", 290.0).toFloat()
                    val isWaxing = phaseAngle < 180f

                    val moonBmp = renderMoonBitmap(
                        context = context,
                        frameIndex = moonFrameIndex,
                        rotationDeg = moonRotationDeg,
                        fraction = moonFraction,
                        isWaxing = isWaxing,
                        sizePx = 96
                    )
                    views.setImageViewBitmap(R.id.widget_dashboard_moon_icon, moonBmp)

                } else {
                    // Repli neutre si aucun payload n'a encore été écrit
                    val bannerBitmap = BannerWidgetRenderer.renderBannerBitmap(
                        context = context,
                        targetWidth = targetWidth,
                        targetHeight = targetHeight,
                        sunAlt = 25f,
                        isNight = false
                    )
                    views.setImageViewBitmap(R.id.widget_dashboard_banner, bannerBitmap)
                    views.setTextViewText(R.id.widget_dashboard_location, "Wal-Asr")
                    views.setTextViewText(R.id.widget_dashboard_dates, "—")
                    views.setTextViewText(R.id.widget_dashboard_temp, "—°")
                    val weatherBmp = LottieWidgetHelper.renderLottieBitmap(context, "clear-day", 180)
                    if (weatherBmp != null) {
                        views.setImageViewBitmap(R.id.widget_dashboard_weather_icon, weatherBmp)
                    }

                    val defaultMoonBmp = renderMoonBitmap(
                        context = context,
                        frameIndex = 216,
                        rotationDeg = 0f,
                        fraction = 0.27f,
                        isWaxing = false,
                        sizePx = 96
                    )
                    views.setImageViewBitmap(R.id.widget_dashboard_moon_icon, defaultMoonBmp)
                }
            } catch (e: Exception) {
                e.printStackTrace()
            } finally {
                PrayerWidgetUpdater.scheduleNextAlarm(context, nextAlarmDelay)
            }

            return views
        }

        private fun applyCardTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int, isRoseGold: Boolean = false, isCafe: Boolean = false) {
            val cardRes = if (isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light
            views.setImageViewResource(R.id.widget_dashboard_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_dashboard_card, "setImageAlpha", alpha255)

            val pillRes = if (isCafe) {
                if (isDark) R.drawable.widget_pill_rosegold_dark else R.drawable.widget_pill_cafe_light
            } else if (isRoseGold) {
                if (isDark) R.drawable.widget_pill_rosegold_dark else R.drawable.widget_pill_rosegold_light
            } else {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_gold_light
            }
            views.setInt(R.id.widget_dashboard_location_pill, "setBackgroundResource", pillRes)
            views.setInt(R.id.widget_dashboard_dates_pill, "setBackgroundResource", pillRes)

            val primaryTextColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val subMutedColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
            val nextStripRes = if (isDark) {
                R.drawable.widget_badge_emerald_dark
            } else if (isCafe) {
                R.drawable.widget_badge_cafe_light
            } else if (isRoseGold) {
                R.drawable.widget_badge_terracotta_light
            } else {
                R.drawable.widget_badge_emerald_light
            }
            views.setInt(R.id.widget_dashboard_next_strip, "setBackgroundResource", nextStripRes)

            val nextLabelColor = if (isDark) Color.parseColor("#A7F3D0") else if (isCafe) Color.parseColor("#6F4E37") else if (isRoseGold) Color.parseColor("#7F1734") else Color.parseColor("#0F4D44")
            val nextNameColor = if (isDark) Color.WHITE else if (isCafe) Color.parseColor("#6F4E37") else if (isRoseGold) Color.parseColor("#7F1734") else Color.parseColor("#0F4D44")
            val countdownColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")

            views.setTextColor(R.id.widget_dashboard_next_label, nextLabelColor)
            views.setTextColor(R.id.widget_dashboard_next_name, nextNameColor)
            views.setTextColor(R.id.widget_dashboard_countdown, countdownColor)

            views.setTextColor(R.id.widget_dashboard_progress_sub, subMutedColor)
            views.setTextColor(R.id.widget_dashboard_progress_percent, subMutedColor)

            // Textes météo sur la bannière céleste
            val bannerMutedColor = if (isDark) Color.parseColor("#CBD5E1") else Color.parseColor("#E2E8F0")
            views.setTextColor(R.id.widget_dashboard_feels_like, if (isDark) Color.parseColor("#E2E8F0") else Color.parseColor("#F1F5F9"))
            views.setTextColor(R.id.widget_dashboard_min_max, bannerMutedColor)

            // Curseur de progression selon le thème
            if (isDark) {
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_dark, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_terracotta_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_cafe_light, android.view.View.GONE)
            } else if (isCafe) {
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_terracotta_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_cafe_light, android.view.View.VISIBLE)
            } else if (isRoseGold) {
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_terracotta_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_cafe_light, android.view.View.GONE)
            } else {
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_terracotta_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_cafe_light, android.view.View.GONE)
            }

            // Pastilles météo atmosphériques (Row 1 & Row 2)
            val metricPillBg = if (isDark) R.drawable.widget_metric_pill_dark else R.drawable.widget_metric_pill_light
            val metricTextColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#334155")
            val metricIds = intArrayOf(
                R.id.widget_dashboard_metric_humidity,
                R.id.widget_dashboard_metric_wind,
                R.id.widget_dashboard_metric_visibility,
                R.id.widget_dashboard_metric_pressure,
                R.id.widget_dashboard_metric_rain,
                R.id.widget_dashboard_metric_dew_point,
                R.id.widget_dashboard_metric_soil_temp,
                R.id.widget_dashboard_metric_cloud_cover
            )
            for (id in metricIds) {
                views.setInt(id, "setBackgroundResource", metricPillBg)
                views.setTextColor(id, metricTextColor)
            }

            // Labels prières du bas (5 prières & Chourouq)
            views.setTextColor(R.id.name_dashboard_fajr, subMutedColor)
            views.setTextColor(R.id.name_dashboard_sunrise, subMutedColor)
            views.setTextColor(R.id.name_dashboard_dhuhr, subMutedColor)
            views.setTextColor(R.id.name_dashboard_asr, subMutedColor)
            views.setTextColor(R.id.name_dashboard_maghrib, subMutedColor)
            views.setTextColor(R.id.name_dashboard_isha, subMutedColor)

            views.setTextColor(R.id.time_dashboard_fajr, primaryTextColor)
            views.setTextColor(R.id.time_dashboard_sunrise, primaryTextColor)
            views.setTextColor(R.id.time_dashboard_dhuhr, primaryTextColor)
            views.setTextColor(R.id.time_dashboard_asr, primaryTextColor)
            views.setTextColor(R.id.time_dashboard_maghrib, primaryTextColor)
            views.setTextColor(R.id.time_dashboard_isha, primaryTextColor)

            // Tuiles Éphémérides Soleil & Lune
            val tileRes = if (isCafe) {
                if (isDark) R.drawable.widget_tile_rosegold_dark else R.drawable.widget_tile_cafe_light
            } else if (isRoseGold) {
                if (isDark) R.drawable.widget_tile_rosegold_dark else R.drawable.widget_tile_rosegold_light
            } else {
                if (isDark) R.drawable.widget_tile_gold_dark else R.drawable.widget_tile_gold_light
            }
            views.setInt(R.id.widget_dashboard_sun_card, "setBackgroundResource", tileRes)
            views.setInt(R.id.widget_dashboard_moon_card, "setBackgroundResource", tileRes)

            val goldAccentColor = if (isDark) Color.parseColor("#CFAE68") else Color.parseColor("#B18336")
            views.setTextColor(R.id.widget_dashboard_sun_title, primaryTextColor)
            views.setTextColor(R.id.widget_dashboard_sun_rise_label, subMutedColor)
            views.setTextColor(R.id.widget_dashboard_sun_rise_time, primaryTextColor)
            views.setTextColor(R.id.widget_dashboard_sun_set_label, subMutedColor)
            views.setTextColor(R.id.widget_dashboard_sun_set_time, primaryTextColor)

            val dividerColor = if (isDark) Color.parseColor("#2E323B") else Color.parseColor("#EDE8DF")
            views.setInt(R.id.widget_dashboard_sun_divider, "setBackgroundColor", dividerColor)

            views.setTextColor(R.id.widget_dashboard_moon_title, primaryTextColor)
            val moonPhaseColor = if (isDark) Color.parseColor("#38BDF8") else if (isCafe) Color.parseColor("#6F4E37") else if (isRoseGold) Color.parseColor("#7F1734") else Color.parseColor("#00798E")
            views.setTextColor(R.id.widget_dashboard_moon_phase_name, moonPhaseColor)
            views.setTextColor(R.id.widget_dashboard_moon_illum, subMutedColor)
        }

        private fun highlightActivePrayerCell(
            views: RemoteViews,
            activeKey: String,
            isDark: Boolean = true,
            isRoseGold: Boolean = false,
            isCafe: Boolean = false
        ) {
            val cells = mapOf(
                "fajr" to Triple(R.id.cell_dashboard_fajr, R.id.name_dashboard_fajr, R.id.time_dashboard_fajr),
                "sunrise" to Triple(R.id.cell_dashboard_sunrise, R.id.name_dashboard_sunrise, R.id.time_dashboard_sunrise),
                "dhuhr" to Triple(R.id.cell_dashboard_dhuhr, R.id.name_dashboard_dhuhr, R.id.time_dashboard_dhuhr),
                "asr" to Triple(R.id.cell_dashboard_asr, R.id.name_dashboard_asr, R.id.time_dashboard_asr),
                "maghrib" to Triple(R.id.cell_dashboard_maghrib, R.id.name_dashboard_maghrib, R.id.time_dashboard_maghrib),
                "isha" to Triple(R.id.cell_dashboard_isha, R.id.name_dashboard_isha, R.id.time_dashboard_isha)
            )

            val inactiveBg = if (isDark) R.drawable.widget_badge_anthracite_dark else R.drawable.widget_badge_anthracite_light
            val activeBg = if (isDark) {
                R.drawable.widget_row_highlight_dark
            } else if (isCafe) {
                R.drawable.widget_row_highlight_cafe_light
            } else if (isRoseGold) {
                R.drawable.widget_row_highlight_terracotta_light
            } else {
                R.drawable.widget_row_highlight_light
            }
            val inactiveNameColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
            val inactiveTimeColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")

            val normalizedKey = when (activeKey.lowercase()) {
                "chourouq" -> "sunrise"
                "dhouhr" -> "dhuhr"
                "icha" -> "isha"
                else -> activeKey.lowercase()
            }

            for ((key, triple) in cells) {
                val (cellId, nameId, timeId) = triple
                if (key == normalizedKey) {
                    views.setInt(cellId, "setBackgroundResource", activeBg)
                    views.setTextColor(nameId, Color.WHITE)
                    views.setTextColor(timeId, Color.WHITE)
                } else {
                    views.setInt(cellId, "setBackgroundResource", inactiveBg)
                    views.setTextColor(nameId, inactiveNameColor)
                    views.setTextColor(timeId, inactiveTimeColor)
                }
            }
        }

        /**
         * Rendu de la phase réelle de la Lune :
         * 1. Charge la photographie astronomique NASA haute résolution (assets/moonPhases/moon.XXXX.jpg).
         * 2. Règle l'orientation réelle du croissant (parallacticAngle / rotationDeg).
         * 3. Masque circulaire parfait.
         * 4. Fallback vectoriel Falak en cas d'erreur de lecture.
         */
        fun renderMoonBitmap(
            context: Context,
            frameIndex: Int,
            rotationDeg: Float = 0f,
            fraction: Float = 0.5f,
            isWaxing: Boolean = true,
            sizePx: Int = 96
        ): Bitmap {
            try {
                val fileName = String.format("moonPhases/moon.%04d.jpg", frameIndex.coerceIn(1, 236))
                context.assets.open(fileName).use { stream ->
                    val rawBmp = BitmapFactory.decodeStream(stream)
                    if (rawBmp != null) {
                        val output = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
                        val canvas = Canvas(output)
                        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

                        val half = sizePx / 2f
                        canvas.drawCircle(half, half, half, paint)
                        paint.xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_IN)

                        val matrix = Matrix()
                        matrix.postTranslate(-rawBmp.width / 2f, -rawBmp.height / 2f)
                        matrix.postRotate(rotationDeg)
                        val scale = sizePx.toFloat() / rawBmp.width.toFloat()
                        matrix.postScale(scale, scale)
                        matrix.postTranslate(half, half)

                        canvas.drawBitmap(rawBmp, matrix, paint)
                        return output
                    }
                }
            } catch (_: Exception) {}

            // Fallback géométrique Falak
            val output = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(output)
            val half = sizePx / 2f
            val r = sizePx * 0.47f

            canvas.save()
            canvas.rotate(rotationDeg, half, half)

            val darkPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#050D0A")
            }
            canvas.drawCircle(half, half, r, darkPaint)

            val litPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#EAEFF6")
            }

            val f = fraction.coerceIn(0f, 1f)
            if (f > 0.02f) {
                val path = Path()
                val rx = r * kotlin.math.abs(2f * f - 1f)
                val rectOuter = RectF(half - r, half - r, half + r, half + r)
                val rectTerm = RectF(half - rx, half - r, half + rx, half + r)

                if (isWaxing) {
                    path.arcTo(rectOuter, -90f, 180f, false)
                    if (f < 0.5f) {
                        path.arcTo(rectTerm, 90f, -180f, false)
                    } else {
                        path.arcTo(rectTerm, 90f, 180f, false)
                    }
                } else {
                    path.arcTo(rectOuter, 90f, 180f, false)
                    if (f < 0.5f) {
                        path.arcTo(rectTerm, -90f, -180f, false)
                    } else {
                        path.arcTo(rectTerm, -90f, 180f, false)
                    }
                }
                path.close()
                canvas.drawPath(path, litPaint)
            }

            canvas.restore()
            return output
        }
    }
}
