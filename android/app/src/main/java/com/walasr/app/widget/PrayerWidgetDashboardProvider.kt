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
import android.view.View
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
            val minWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 340)
            val bannerWidthDp = (minWidthDp - 18f).coerceAtLeast(260f)
            val bannerAspect = bannerWidthDp / 136f
            val targetW = Math.max((bannerWidthDp * density * 2f).toInt(), 1200)
            val targetH = (targetW / bannerAspect).toInt()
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
        val minWidthDp = newOptions.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 340)
        val bannerWidthDp = (minWidthDp - 18f).coerceAtLeast(260f)
        val bannerAspect = bannerWidthDp / 136f
        val targetW = Math.max((bannerWidthDp * density * 2f).toInt(), 1200)
        val targetH = (targetW / bannerAspect).toInt()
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
                    val minWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 340)
                    val bannerWidthDp = (minWidthDp - 18f).coerceAtLeast(260f)
                    val bannerAspect = bannerWidthDp / 136f
                    val targetW = Math.max((bannerWidthDp * density * 2f).toInt(), 1200)
                    val targetH = (targetW / bannerAspect).toInt()
                    val views = buildViews(context, targetW, targetH)
                    mgr.updateAppWidget(id, views)
                }
            }
        }

        fun buildViews(context: Context, targetWidth: Int = 1200, targetHeight: Int = 508): RemoteViews {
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
                    val isBordeaux = goldTheme == "bordeaux"
                    val isCafe = goldTheme == "cafe"
                    val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref, json)
                    val colors = resolveThemeColors(isDark, isBordeaux, isCafe)
                    applyCardTheme(views, isDark, opacityVal, isBordeaux, isCafe)

                    val language = json.optString("language", "fr").lowercase()
                    val cityName = WidgetTypographyRenderer.localizeCity(json.optString("cityName", "Dakar"), language)
                    val widgetDates = WidgetTypographyRenderer.formatDigitsForLang(json.optString("widgetDates", json.optString("hijriDate", "—")), language)

                    val creamWalAsr = Color.parseColor("#F2E7D2")
                    views.setImageViewBitmap(
                        R.id.widget_dashboard_location,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            cityName,
                            10.5f,
                            creamWalAsr,
                            WidgetTypographyRenderer.getOutfitBold(context)
                        )
                    )
                    views.setImageViewBitmap(
                        R.id.widget_dashboard_dates,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            widgetDates,
                            9.5f,
                            creamWalAsr,
                            WidgetTypographyRenderer.getOutfitBold(context)
                        )
                    )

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

                    // 4. Météo sur la bannière en Outfit officiel
                    val weatherTemp = json.optString("weatherTemp", "")
                    val weatherCondition = json.optString("weatherCondition", "")
                    val weatherFeelsLike = json.optString("weatherFeelsLike", "")
                    val weatherMinMax = json.optString("weatherTodayMinMax", "")

                    val displayTemp = WidgetTypographyRenderer.formatDigitsForLang(if (weatherTemp.isNotEmpty()) weatherTemp else "—°", language)
                    views.setImageViewBitmap(
                        R.id.widget_dashboard_temp,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            displayTemp,
                            34f,
                            creamWalAsr,
                            WidgetTypographyRenderer.getOutfitBlack(context),
                            withShadow = true
                        )
                    )

                    val rawDisplayMinMax = if (weatherMinMax.isNotEmpty()) {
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
                    val displayMinMax = WidgetTypographyRenderer.formatDigitsForLang(rawDisplayMinMax, language)
                    val feelsLikeFormatted = WidgetTypographyRenderer.formatDigitsForLang(weatherFeelsLike, language)

                    // Rendu unifié des 3 lignes avec interlignes serrés parfaits (1.8dp)
                    val weatherBlockBmp = WidgetTypographyRenderer.createWeatherBlockBitmap(
                        context = context,
                        condition = weatherCondition,
                        feelsLike = feelsLikeFormatted,
                        minMax = displayMinMax,
                        feelsLikeColor = colors.feelsLikeColor,
                        minMaxColor = colors.minMaxColor
                    )
                    views.setImageViewBitmap(R.id.widget_dashboard_condition, weatherBlockBmp)
                    views.setViewVisibility(R.id.widget_dashboard_feels_like, android.view.View.GONE)
                    views.setViewVisibility(R.id.widget_dashboard_min_max, android.view.View.GONE)

                    val weatherCode = json.optInt("weatherCode", 800)
                    val isDayWeather = json.optBoolean("isDay", !isNight)
                    val lottieWeatherName = LottieWidgetHelper.resolveWeatherLottieName(weatherCode, isDayWeather)
                    val weatherBmp = LottieWidgetHelper.renderLottieBitmap(context, lottieWeatherName, 240)
                        ?: LottieWidgetHelper.renderLottieBitmap(context, if (isDayWeather) "clear-day" else "clear-night", 240)
                    if (weatherBmp != null) {
                        views.setImageViewBitmap(R.id.widget_dashboard_weather_icon, weatherBmp)
                    }

                    // 5. Pastilles Métriques Atmosphériques (Outfit Medium centré)
                    val humidityVal = json.optInt("weatherHumidity", 75)
                    val windVal = json.optInt("weatherWind", 11)
                    val visVal = json.optInt("weatherVisibility", 20)
                    val pressureVal = json.optInt("weatherPressure", 1009)
                    val rainVal = json.optInt("weatherPrecip", 95)

                    val dewPointStr = json.optString("weatherDewPointStr", "💧 Rosée 23°")
                    val soilTempStr = json.optString("weatherSoilTempStr", "🌡️ Sol 32°")
                    val cloudCoverStr = json.optString("weatherCloudCoverStr", "☁️ Nuages 43%")

                    val isAr = (language == "ar")
                    val metricList = arrayOf(
                        Pair(R.id.widget_dashboard_metric_humidity, if (isAr) "💧 ${WidgetTypographyRenderer.toArabicDigits(humidityVal.toString())}٪" else "💧 $humidityVal%"),
                        Pair(R.id.widget_dashboard_metric_wind, if (isAr) "💨 ${WidgetTypographyRenderer.toArabicDigits(windVal.toString())} كم/س" else "💨 $windVal km/h"),
                        Pair(R.id.widget_dashboard_metric_visibility, if (isAr) "👁 ${WidgetTypographyRenderer.toArabicDigits(visVal.toString())} كم" else "👁 $visVal km"),
                        Pair(R.id.widget_dashboard_metric_pressure, if (isAr) "⏱ ${WidgetTypographyRenderer.toArabicDigits(pressureVal.toString())} هـ.با" else "⏱ $pressureVal hPa"),
                        Pair(R.id.widget_dashboard_metric_rain, if (isAr) "☂ ${WidgetTypographyRenderer.toArabicDigits(rainVal.toString())}٪" else "☂ $rainVal%"),
                        Pair(R.id.widget_dashboard_metric_dew_point, WidgetTypographyRenderer.formatDigitsForLang(dewPointStr, language)),
                        Pair(R.id.widget_dashboard_metric_soil_temp, WidgetTypographyRenderer.formatDigitsForLang(soilTempStr, language)),
                        Pair(R.id.widget_dashboard_metric_cloud_cover, WidgetTypographyRenderer.formatDigitsForLang(cloudCoverStr, language))
                    )
                    for ((id, text) in metricList) {
                        views.setImageViewBitmap(
                            id,
                            WidgetTypographyRenderer.createTextBitmap(
                                context,
                                text,
                                7.2f,
                                colors.metricTextColor,
                                WidgetTypographyRenderer.getOutfitMedium(context),
                                align = Paint.Align.CENTER
                            )
                        )
                    }

                    // 6. Prochaine Prière & Curseur de progression (Outfit officiel)
                    val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)
                    nextAlarmDelay = dynamicState.millisUntilNext

                    if (dynamicState.activeHeader.isEmpty()) {
                        views.setViewVisibility(R.id.widget_dashboard_next_label, View.GONE)
                        views.setViewVisibility(R.id.widget_dashboard_next_dot, View.GONE)
                    } else {
                        views.setViewVisibility(R.id.widget_dashboard_next_label, View.VISIBLE)
                        views.setViewVisibility(R.id.widget_dashboard_next_dot, View.VISIBLE)
                        views.setImageViewBitmap(
                            R.id.widget_dashboard_next_label,
                            WidgetTypographyRenderer.createTextBitmap(
                                context,
                                dynamicState.activeHeader,
                                8.0f,
                                colors.nextLabelColor,
                                WidgetTypographyRenderer.getOutfitBold(context),
                                letterSpacing = 0.03f
                            )
                        )
                    }
                    views.setImageViewBitmap(
                        R.id.widget_dashboard_next_name,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            dynamicState.activeName,
                            11.5f,
                            colors.nextNameColor,
                            WidgetTypographyRenderer.getOutfitBold(context)
                        )
                    )
                    views.setImageViewBitmap(
                        R.id.widget_dashboard_countdown,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            WidgetTypographyRenderer.formatDigitsForLang(dynamicState.countdownText, language),
                            11.5f,
                            colors.countdownColor,
                            WidgetTypographyRenderer.getOutfitMedium(context)
                        )
                    )

                    views.setProgressBar(R.id.widget_dashboard_progress_bar_dark, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_dashboard_progress_bar_light, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_dashboard_progress_bar_bordeaux_light, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_dashboard_progress_bar_cafe_light, 100, dynamicState.dynamicProgressPercent, false)

                    views.setImageViewBitmap(
                        R.id.widget_dashboard_progress_sub,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            WidgetTypographyRenderer.formatDigitsForLang(dynamicState.previousPrayerSummary, language),
                            8.5f,
                            colors.subMutedColor,
                            WidgetTypographyRenderer.getOutfitMedium(context)
                        )
                    )
                    views.setImageViewBitmap(
                        R.id.widget_dashboard_progress_percent,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            WidgetTypographyRenderer.formatDigitsForLang(dynamicState.progressPercentText, language),
                            8.5f,
                            colors.subMutedColor,
                            WidgetTypographyRenderer.getOutfitSemiBold(context)
                        )
                    )

                    // 7. Grille des 5 Prières (+ Chourouq) rendue en Outfit véritable
                    val times = json.optJSONObject("times")
                    val labels = json.optJSONObject("prayerLabels")
                    val isFriday = json.optBoolean("isFriday", false) || Calendar.getInstance().get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY
                    renderPrayerCards(
                        views = views,
                        context = context,
                        times = times,
                        labels = labels,
                        activeKey = dynamicState.activeKey,
                        isDark = isDark,
                        isBordeaux = isBordeaux,
                        isCafe = isCafe,
                        primaryColor = colors.primaryTextColor,
                        mutedColor = colors.subMutedColor,
                        isFriday = isFriday,
                        language = language
                    )

                    // 8. Éphéméride Lune : PHASES DU CYCLE en Outfit véritable
                    bindLinearMoonPhases(views, context, json, language, colors, isDark)

                    // 9. Marées : Prochaine marée (Marée haute / basse, compte à rebours, coefficient)
                    bindTidesCard(views, context, json, language, colors, isDark)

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

                    val defaultColors = resolveThemeColors(true, false, false)
                    views.setImageViewBitmap(
                        R.id.widget_dashboard_location,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            "Wal-Asr",
                            10.5f,
                            defaultColors.primaryTextColor,
                            WidgetTypographyRenderer.getOutfitBold(context)
                        )
                    )
                    views.setImageViewBitmap(
                        R.id.widget_dashboard_dates,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            "—",
                            9.5f,
                            defaultColors.primaryTextColor,
                            WidgetTypographyRenderer.getOutfitBold(context)
                        )
                    )
                    views.setImageViewBitmap(
                        R.id.widget_dashboard_temp,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            "—°",
                            32f,
                            Color.parseColor("#F2E7D2"),
                            WidgetTypographyRenderer.getOutfitBlack(context)
                        )
                    )
                    val weatherBmp = LottieWidgetHelper.renderLottieBitmap(context, "clear-day", 180)
                    if (weatherBmp != null) {
                        views.setImageViewBitmap(R.id.widget_dashboard_weather_icon, weatherBmp)
                    }

                    renderPrayerCards(
                        views = views,
                        context = context,
                        times = null,
                        labels = null,
                        activeKey = "dhuhr",
                        isDark = true,
                        isBordeaux = false,
                        isCafe = false,
                        primaryColor = defaultColors.primaryTextColor,
                        mutedColor = defaultColors.subMutedColor
                    )

                    bindLinearMoonPhases(views, context, null, "fr", defaultColors, isDark = true)
                    bindTidesCard(views, context, null, "fr", defaultColors, isDark = true)
                }
            } catch (e: Exception) {
                e.printStackTrace()
            } finally {
                PrayerWidgetUpdater.scheduleNextAlarm(context, nextAlarmDelay)
            }

            return views
        }

        data class DashboardThemeColors(
            val primaryTextColor: Int,
            val subMutedColor: Int,
            val themeAccentColor: Int,
            val metricTextColor: Int,
            val nextLabelColor: Int,
            val nextNameColor: Int,
            val countdownColor: Int,
            val feelsLikeColor: Int,
            val minMaxColor: Int,
            val inactivePhaseNameColor: Int,
            val inactivePhaseDateColor: Int,
            val inactivePhaseTimeColor: Int
        )

        private fun resolveThemeColors(isDark: Boolean, isBordeaux: Boolean, isCafe: Boolean): DashboardThemeColors {
            val primaryTextColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val subMutedColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
            val themeAccentColor = if (isDark) {
                Color.parseColor("#62B89A")
            } else if (isCafe) {
                Color.parseColor("#6F4E37")
            } else if (isBordeaux) {
                Color.parseColor("#7F1734")
            } else {
                Color.parseColor("#0F4D44")
            }
            val metricTextColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#334155")
            val nextLabelColor = if (isDark) Color.parseColor("#A7F3D0") else if (isCafe) Color.parseColor("#6F4E37") else if (isBordeaux) Color.parseColor("#7F1734") else Color.parseColor("#0F4D44")
            val nextNameColor = if (isDark) Color.WHITE else if (isCafe) Color.parseColor("#6F4E37") else if (isBordeaux) Color.parseColor("#7F1734") else Color.parseColor("#0F4D44")
            val countdownColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val feelsLikeColor = if (isDark) Color.parseColor("#E2E8F0") else Color.parseColor("#F1F5F9")
            val minMaxColor = if (isDark) Color.parseColor("#CBD5E1") else Color.parseColor("#E2E8F0")

            val inactivePhaseNameColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val inactivePhaseDateColor = if (isDark) {
                Color.parseColor("#F2E7D2")
            } else if (isCafe) {
                Color.parseColor("#5A4537")
            } else if (isBordeaux) {
                Color.parseColor("#6A2638")
            } else {
                Color.parseColor("#1B4D43")
            }
            val inactivePhaseTimeColor = if (isDark) {
                Color.parseColor("#D5CEC4")
            } else if (isCafe) {
                Color.parseColor("#7D6B5D")
            } else if (isBordeaux) {
                Color.parseColor("#7D4E5B")
            } else {
                Color.parseColor("#3B6158")
            }

            return DashboardThemeColors(
                primaryTextColor = primaryTextColor,
                subMutedColor = subMutedColor,
                themeAccentColor = themeAccentColor,
                metricTextColor = metricTextColor,
                nextLabelColor = nextLabelColor,
                nextNameColor = nextNameColor,
                countdownColor = countdownColor,
                feelsLikeColor = feelsLikeColor,
                minMaxColor = minMaxColor,
                inactivePhaseNameColor = inactivePhaseNameColor,
                inactivePhaseDateColor = inactivePhaseDateColor,
                inactivePhaseTimeColor = inactivePhaseTimeColor
            )
        }

        private fun applyCardTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int, isBordeaux: Boolean = false, isCafe: Boolean = false) {
            val cardRes = if (isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light
            views.setImageViewResource(R.id.widget_dashboard_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_dashboard_card, "setImageAlpha", alpha255)

            val pillRes = if (isCafe) {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_cafe_light
            } else if (isBordeaux) {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_bordeaux_light
            } else {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_gold_light
            }
            views.setInt(R.id.widget_dashboard_location_pill, "setBackgroundResource", pillRes)
            views.setInt(R.id.widget_dashboard_dates_pill, "setBackgroundResource", pillRes)

            val nextStripRes = if (isDark) {
                R.drawable.widget_badge_emerald_dark
            } else if (isCafe) {
                R.drawable.widget_badge_cafe_light
            } else if (isBordeaux) {
                R.drawable.widget_badge_bordeaux_light
            } else {
                R.drawable.widget_badge_emerald_light
            }
            views.setInt(R.id.widget_dashboard_next_strip, "setBackgroundResource", nextStripRes)

            // Curseur de progression selon le thème
            if (isDark) {
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_dark, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_bordeaux_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_cafe_light, android.view.View.GONE)
            } else if (isCafe) {
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_bordeaux_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_cafe_light, android.view.View.VISIBLE)
            } else if (isBordeaux) {
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_bordeaux_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_cafe_light, android.view.View.GONE)
            } else {
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_bordeaux_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_progress_bar_cafe_light, android.view.View.GONE)
            }

            // Pastilles météo atmosphériques (Row 1 & Row 2)
            val metricPillBg = if (isDark) R.drawable.widget_metric_pill_dark else R.drawable.widget_metric_pill_light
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
            }

            // Tuile Éphéméride Lune
            val tileRes = if (isCafe) {
                if (isDark) R.drawable.widget_tile_gold_dark else R.drawable.widget_tile_cafe_light
            } else if (isBordeaux) {
                if (isDark) R.drawable.widget_tile_gold_dark else R.drawable.widget_tile_bordeaux_light
            } else {
                if (isDark) R.drawable.widget_tile_gold_dark else R.drawable.widget_tile_gold_light
            }
            views.setInt(R.id.widget_dashboard_moon_card, "setBackgroundResource", tileRes)
            views.setInt(R.id.widget_dashboard_tide_card, "setBackgroundResource", tileRes)

            val badgeBgRes = if (isDark) {
                R.drawable.widget_badge_emerald_dark
            } else if (isCafe) {
                R.drawable.widget_badge_cafe_light
            } else if (isBordeaux) {
                R.drawable.widget_badge_bordeaux_light
            } else {
                R.drawable.widget_badge_emerald_light
            }
            views.setInt(R.id.widget_dashboard_moon_next_badge, "setBackgroundResource", badgeBgRes)
            views.setInt(R.id.widget_dashboard_tide_badge, "setBackgroundResource", badgeBgRes)

            // Progression du quartier
            if (isDark) {
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_dark, View.VISIBLE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_light, View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_bordeaux_light, View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_cafe_light, View.GONE)
            } else if (isCafe) {
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_dark, View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_light, View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_bordeaux_light, View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_cafe_light, View.VISIBLE)
            } else if (isBordeaux) {
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_dark, View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_light, View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_bordeaux_light, View.VISIBLE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_cafe_light, View.GONE)
            } else {
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_dark, View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_light, View.VISIBLE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_bordeaux_light, View.GONE)
                views.setViewVisibility(R.id.widget_dashboard_moon_progress_bar_cafe_light, View.GONE)
            }

            val sepColor = if (isDark) {
                Color.parseColor("#1FFFFFFF")
            } else if (isCafe) {
                Color.parseColor("#256F4E37")
            } else if (isBordeaux) {
                Color.parseColor("#257F1734")
            } else {
                Color.parseColor("#250F4D44")
            }
            views.setInt(R.id.widget_dashboard_moon_sep_1, "setBackgroundColor", sepColor)
            views.setInt(R.id.widget_dashboard_moon_sep_2, "setBackgroundColor", sepColor)
            views.setInt(R.id.widget_dashboard_moon_sep_3, "setBackgroundColor", sepColor)
        }

        private data class PrayerCardInfo(
            val key: String,
            val cellId: Int,
            val nameId: Int,
            val timeId: Int,
            val defaultLabel: String,
            val labelKey: String
        )

        private fun renderPrayerCards(
            views: RemoteViews,
            context: Context,
            times: JSONObject?,
            labels: JSONObject?,
            activeKey: String,
            isDark: Boolean,
            isBordeaux: Boolean,
            isCafe: Boolean,
            primaryColor: Int,
            mutedColor: Int,
            isFriday: Boolean = false,
            language: String = "fr"
        ) {
            val dhuhrLabel = if (isFriday) {
                if (language == "ar") "الجمعة" else if (language == "en") "Jumu'ah" else "Joumou'a"
            } else {
                if (language == "ar") "الظهر" else if (language == "en") "Dhuhr" else "Dhouhr"
            }
            val list = listOf(
                PrayerCardInfo("fajr", R.id.cell_dashboard_fajr, R.id.name_dashboard_fajr, R.id.time_dashboard_fajr, if (language == "ar") "الفجر" else "Fajr", "fajr"),
                PrayerCardInfo("sunrise", R.id.cell_dashboard_sunrise, R.id.name_dashboard_sunrise, R.id.time_dashboard_sunrise, if (language == "ar") "الشروق" else if (language == "en") "Sunrise" else "Chourouq", "sunrise"),
                PrayerCardInfo("dhuhr", R.id.cell_dashboard_dhuhr, R.id.name_dashboard_dhuhr, R.id.time_dashboard_dhuhr, dhuhrLabel, "dhuhr"),
                PrayerCardInfo("asr", R.id.cell_dashboard_asr, R.id.name_dashboard_asr, R.id.time_dashboard_asr, if (language == "ar") "العصر" else "Asr", "asr"),
                PrayerCardInfo("maghrib", R.id.cell_dashboard_maghrib, R.id.name_dashboard_maghrib, R.id.time_dashboard_maghrib, if (language == "ar") "المغرب" else "Maghrib", "maghrib"),
                PrayerCardInfo("isha", R.id.cell_dashboard_isha, R.id.name_dashboard_isha, R.id.time_dashboard_isha, if (language == "ar") "العشاء" else if (language == "en") "Isha" else "Icha", "isha")
            )

            val inactiveBg = if (isDark) R.drawable.widget_badge_anthracite_dark else R.drawable.widget_badge_anthracite_light
            val activeBg = if (isDark) {
                R.drawable.widget_row_highlight_dark
            } else if (isCafe) {
                R.drawable.widget_row_highlight_cafe_light
            } else if (isBordeaux) {
                R.drawable.widget_row_highlight_bordeaux_light
            } else {
                R.drawable.widget_row_highlight_light
            }

            val normalizedKey = when (activeKey.lowercase()) {
                "chourouq" -> "sunrise"
                "dhouhr", "joumoua", "jumuah" -> "dhuhr"
                "icha" -> "isha"
                else -> activeKey.lowercase()
            }

            for (item in list) {
                val isActive = (item.key == normalizedKey)
                views.setInt(item.cellId, "setBackgroundResource", if (isActive) activeBg else inactiveBg)

                val nameStr = if (item.key == "dhuhr" && isFriday) {
                    dhuhrLabel
                } else {
                    labels?.optString(item.labelKey, item.defaultLabel) ?: item.defaultLabel
                }
                val rawTimeStr = times?.optString(item.labelKey, "--:--") ?: "--:--"
                val timeStr = WidgetTypographyRenderer.formatTimeForLang(rawTimeStr, language)

                val nameColor = if (isActive) Color.WHITE else mutedColor
                val timeColor = if (isActive) Color.WHITE else primaryColor

                val nameFont = if (isActive) WidgetTypographyRenderer.getOutfitBold(context) else WidgetTypographyRenderer.getOutfitMedium(context)
                val timeFont = if (isActive) WidgetTypographyRenderer.getOutfitBlack(context) else WidgetTypographyRenderer.getOutfitBold(context)

                views.setImageViewBitmap(
                    item.nameId,
                    WidgetTypographyRenderer.createTextBitmap(context, nameStr, 9f, nameColor, nameFont, align = Paint.Align.CENTER)
                )
                views.setImageViewBitmap(
                    item.timeId,
                    WidgetTypographyRenderer.createTextBitmap(context, timeStr, 10.5f, timeColor, timeFont, align = Paint.Align.CENTER)
                )
            }
        }

        fun computeRealtimeMoonPhase(nowMillis: Long, language: String): String {
            // Synodic lunar cycle: ~29.530588853 days
            // Known New Moon reference epoch: 2000-01-06 18:14:00 UTC = 947182440000L
            val daysSinceEpoch = (nowMillis - 947182440000L) / 86400000.0
            val synodicMonth = 29.530588853
            val phaseDays = (daysSinceEpoch % synodicMonth + synodicMonth) % synodicMonth
            val phaseAngle = (phaseDays / synodicMonth) * 360.0

            return when {
                phaseAngle >= 357.0 || phaseAngle < 3.0 -> when (language) {
                    "ar" -> "محاق"
                    "en" -> "New Moon"
                    else -> "Nouvelle lune"
                }
                phaseAngle < 87.0 -> when (language) {
                    "ar" -> "هلال متزايد"
                    "en" -> "Waxing Crescent"
                    else -> "Premier croissant"
                }
                phaseAngle <= 93.0 -> when (language) {
                    "ar" -> "تربيع أول"
                    "en" -> "First Quarter"
                    else -> "Premier quartier"
                }
                phaseAngle < 177.0 -> when (language) {
                    "ar" -> "أحدب متزايد"
                    "en" -> "Waxing Gibbous"
                    else -> "Gibbeuse croissante"
                }
                phaseAngle <= 183.0 -> when (language) {
                    "ar" -> "بدر"
                    "en" -> "Full Moon"
                    else -> "Pleine lune"
                }
                phaseAngle < 267.0 -> when (language) {
                    "ar" -> "أحدب متناقص"
                    "en" -> "Waning Gibbous"
                    else -> "Gibbeuse décroissante"
                }
                phaseAngle <= 273.0 -> when (language) {
                    "ar" -> "تربيع أخير"
                    "en" -> "Last Quarter"
                    else -> "Dernier quartier"
                }
                else -> when (language) {
                    "ar" -> "هلال متناقص"
                    "en" -> "Waning Crescent"
                    else -> "Dernier croissant"
                }
            }
        }

        private fun bindLinearMoonPhases(
            views: RemoteViews,
            context: Context,
            json: JSONObject?,
            language: String,
            colors: DashboardThemeColors,
            isDark: Boolean = true
        ) {
            val currentPhase = json?.optString("moonPhaseName")?.takeIf { it.isNotEmpty() }
                ?: json?.optString("moonCycleTitle")?.takeIf { it.isNotEmpty() && it != "PHASES DU CYCLE" && it != "LUNAR PHASES" && it != "أطوار الدورة القمرية" }
                ?: computeRealtimeMoonPhase(System.currentTimeMillis(), language)

            val title = if (language == "ar") currentPhase else currentPhase.uppercase()
            val moonTitleColor = if (isDark) colors.primaryTextColor else colors.themeAccentColor
            views.setImageViewBitmap(
                R.id.widget_dashboard_moon_title,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    title,
                    8.0f,
                    moonTitleColor,
                    WidgetTypographyRenderer.getOutfitBold(context),
                    letterSpacing = 0.03f
                )
            )

            val nextBadgeLabel = json?.optString("nextBadgeLabel", if (language == "ar") "القادم" else if (language == "en") "Next" else "Prochain")
                ?: (if (language == "ar") "القادم" else if (language == "en") "Next" else "Prochain")
            views.setImageViewBitmap(
                R.id.widget_dashboard_moon_next_badge,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    nextBadgeLabel,
                    7.5f,
                    colors.themeAccentColor,
                    WidgetTypographyRenderer.getOutfitBold(context)
                )
            )

            val rawCurrentPctStr = json?.optString("moonProgressCurrent", "—") ?: "—"
            val rawTargetPctStr = json?.optString("moonProgressTarget", "—") ?: "—"
            val currentPctStr = WidgetTypographyRenderer.formatDigitsForLang(rawCurrentPctStr, language)
            val targetPctStr = WidgetTypographyRenderer.formatDigitsForLang(rawTargetPctStr, language)
            val progressPct = json?.optInt("moonProgressPct", 0) ?: 0

            views.setImageViewBitmap(
                R.id.widget_dashboard_moon_progress_current,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    currentPctStr,
                    8f,
                    colors.primaryTextColor,
                    WidgetTypographyRenderer.getOutfitBold(context)
                )
            )
            views.setImageViewBitmap(
                R.id.widget_dashboard_moon_progress_target,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    targetPctStr,
                    8f,
                    colors.themeAccentColor,
                    WidgetTypographyRenderer.getOutfitBold(context)
                )
            )

            val barIds = intArrayOf(
                R.id.widget_dashboard_moon_progress_bar_dark,
                R.id.widget_dashboard_moon_progress_bar_light,
                R.id.widget_dashboard_moon_progress_bar_bordeaux_light,
                R.id.widget_dashboard_moon_progress_bar_cafe_light
            )
            for (barId in barIds) {
                views.setProgressBar(barId, 100, progressPct, false)
            }

            val upcomingPhases = json?.optJSONArray("upcomingMoonPhases")
            val hasPhases = upcomingPhases != null && upcomingPhases.length() > 0

            val iconIds = intArrayOf(
                R.id.widget_dashboard_moon_phase_1_icon,
                R.id.widget_dashboard_moon_phase_2_icon,
                R.id.widget_dashboard_moon_phase_3_icon,
                R.id.widget_dashboard_moon_phase_4_icon
            )
            val nameIds = intArrayOf(
                R.id.widget_dashboard_moon_phase_1_name,
                R.id.widget_dashboard_moon_phase_2_name,
                R.id.widget_dashboard_moon_phase_3_name,
                R.id.widget_dashboard_moon_phase_4_name
            )
            val dateIds = intArrayOf(
                R.id.widget_dashboard_moon_phase_1_date,
                R.id.widget_dashboard_moon_phase_2_date,
                R.id.widget_dashboard_moon_phase_3_date,
                R.id.widget_dashboard_moon_phase_4_date
            )
            val timeIds = intArrayOf(
                R.id.widget_dashboard_moon_phase_1_time,
                R.id.widget_dashboard_moon_phase_2_time,
                R.id.widget_dashboard_moon_phase_3_time,
                R.id.widget_dashboard_moon_phase_4_time
            )

            val defaultQuarters = arrayOf(
                Triple(1, if (language == "ar") "محاق" else if (language == "en") "New Moon" else "Nouvelle lune", "—"),
                Triple(60, if (language == "ar") "تربيع أول" else if (language == "en") "First Quarter" else "Premier quartier", "—"),
                Triple(119, if (language == "ar") "بدر" else if (language == "en") "Full Moon" else "Pleine lune", "—"),
                Triple(178, if (language == "ar") "تربيع أخير" else if (language == "en") "Last Quarter" else "Dernier quartier", "—")
            )

            for (i in 0..3) {
                val frameIndex: Int
                val label: String
                val dateStr: String
                val timeStr: String

                if (hasPhases && i < upcomingPhases!!.length()) {
                    val item = upcomingPhases.getJSONObject(i)
                    frameIndex = item.optInt("frameIndex", defaultQuarters[i].first)
                    label = item.optString("label", defaultQuarters[i].second)
                    val rawD = item.optString("dateStr", "")
                    val rawT = item.optString("timeStr", "")
                    dateStr = WidgetTypographyRenderer.formatDigitsForLang(rawD, language)
                    timeStr = WidgetTypographyRenderer.formatTimeForLang(rawT, language)
                } else {
                    frameIndex = defaultQuarters[i].first
                    label = defaultQuarters[i].second
                    dateStr = defaultQuarters[i].third
                    timeStr = ""
                }

                val targetFraction = when (frameIndex) {
                    1 -> 0.0f
                    60 -> 0.5f
                    119 -> 1.0f
                    178 -> 0.5f
                    else -> 0.5f
                }
                val phaseBmp = renderMoonBitmap(
                    context = context,
                    frameIndex = frameIndex,
                    rotationDeg = 0f,
                    fraction = targetFraction,
                    isWaxing = (frameIndex <= 119),
                    sizePx = 72
                )

                views.setImageViewBitmap(iconIds[i], phaseBmp)

                val nColor = if (i == 0) colors.themeAccentColor else colors.inactivePhaseNameColor
                val dColor = if (i == 0) colors.themeAccentColor else colors.inactivePhaseDateColor
                val tColor = if (i == 0) colors.themeAccentColor else colors.inactivePhaseTimeColor
                val font = if (i == 0) WidgetTypographyRenderer.getOutfitBold(context) else WidgetTypographyRenderer.getOutfitMedium(context)
                val dateFont = if (i == 0) WidgetTypographyRenderer.getOutfitBold(context) else WidgetTypographyRenderer.getOutfitSemiBold(context)

                views.setImageViewBitmap(
                    nameIds[i],
                    WidgetTypographyRenderer.createTextBitmap(context, label, 8f, nColor, font, align = Paint.Align.CENTER)
                )
                views.setImageViewBitmap(
                    dateIds[i],
                    WidgetTypographyRenderer.createTextBitmap(context, dateStr, 7.5f, dColor, dateFont, align = Paint.Align.CENTER)
                )
                views.setImageViewBitmap(
                    timeIds[i],
                    WidgetTypographyRenderer.createTextBitmap(context, timeStr, 7f, tColor, font, align = Paint.Align.CENTER)
                )
            }
        }

        private fun bindTidesCard(
            views: RemoteViews,
            context: Context,
            json: JSONObject?,
            language: String,
            colors: DashboardThemeColors,
            isDark: Boolean
        ) {
            val tideJson = json?.optJSONObject("tides")
            val tideType = json?.optString("tideNextType")?.takeIf { it.isNotEmpty() }
                ?: tideJson?.optString("nextType", "high") ?: "high"
            val isHigh = (tideType == "high")

            val defaultTypeLabel = if (isHigh) {
                if (language == "ar") "المدّ" else if (language == "en") "High tide" else "Marée haute"
            } else {
                if (language == "ar") "الجزر" else if (language == "en") "Low tide" else "Marée basse"
            }
            val typeLabel = json?.optString("tideNextTypeLabel")?.takeIf { it.isNotEmpty() }
                ?: tideJson?.optString("nextTypeLabel", defaultTypeLabel) ?: defaultTypeLabel

            val defaultDay = if (language == "ar") "اليوم" else if (language == "en") "Today" else "Auj."
            val dayLabel = json?.optString("tideNextDay")?.takeIf { it.isNotEmpty() }
                ?: tideJson?.optString("nextDayLabel", defaultDay) ?: defaultDay

            val rawTimeFormatted = json?.optString("tideNextTime")?.takeIf { it.isNotEmpty() }
                ?: tideJson?.optString("nextTimeFormatted", "04:21") ?: "04:21"
            val timeFormatted = WidgetTypographyRenderer.formatTimeForLang(rawTimeFormatted, language)

            val defaultCountdown = if (language == "ar") "في — د" else if (language == "en") "in — min" else "dans 39 min"
            val rawCountdownText = json?.optString("tideNextCountdown")?.takeIf { it.isNotEmpty() }
                ?: tideJson?.optString("nextCountdownText", defaultCountdown) ?: defaultCountdown
            val countdownText = WidgetTypographyRenderer.formatDigitsForLang(rawCountdownText, language)

            val coefficient = json?.optInt("tideCoefficient", tideJson?.optInt("coefficient", 63) ?: 63) ?: 63

            // 1. Dessin de l'icône de marée vectorielle (flèche haute ou basse dans pastille 34dp)
            val iconBmp = renderTideArrowBitmap(context, isHigh = isHigh, isDark = isDark, sizeDp = 34)
            views.setImageViewBitmap(R.id.widget_dashboard_tide_icon, iconBmp)

            // 2. Titre : Type (Jour) · Heure
            val titleStr = "$typeLabel ($dayLabel) · $timeFormatted"
            views.setImageViewBitmap(
                R.id.widget_dashboard_tide_title,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    titleStr,
                    11.5f,
                    colors.primaryTextColor,
                    WidgetTypographyRenderer.getOutfitBold(context)
                )
            )

            // 3. Décompte : dans X min
            val countdownColor = if (isHigh) {
                if (isDark) Color.parseColor("#34D399") else Color.parseColor("#059669")
            } else {
                if (isDark) Color.parseColor("#38BDF8") else Color.parseColor("#0284C7")
            }
            views.setImageViewBitmap(
                R.id.widget_dashboard_tide_countdown,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    countdownText,
                    10f,
                    countdownColor,
                    WidgetTypographyRenderer.getOutfitSemiBold(context)
                )
            )

            // 4. Badge Coefficient
            val badgeText = if (language == "ar") {
                "معامل ${WidgetTypographyRenderer.toArabicDigits(coefficient.toString())}"
            } else {
                "Coeff. $coefficient"
            }
            views.setImageViewBitmap(
                R.id.widget_dashboard_tide_badge,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    badgeText,
                    8.5f,
                    colors.themeAccentColor,
                    WidgetTypographyRenderer.getOutfitBold(context)
                )
            )
        }

        fun renderTideArrowBitmap(
            context: Context,
            isHigh: Boolean,
            isDark: Boolean,
            sizeDp: Int = 34
        ): Bitmap {
            val density = context.resources.displayMetrics.density
            val px = (sizeDp * density).toInt().coerceAtLeast(48)
            val bitmap = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bitmap)
            val paint = Paint(Paint.ANTI_ALIAS_FLAG)

            val half = px / 2f
            val radius = half - density * 1f

            // Fond circulaire translucide
            paint.style = Paint.Style.FILL
            paint.color = if (isHigh) {
                if (isDark) Color.argb(45, 16, 185, 129) else Color.argb(40, 16, 185, 129)
            } else {
                if (isDark) Color.argb(45, 2, 132, 199) else Color.argb(40, 2, 132, 199)
            }
            canvas.drawCircle(half, half, radius, paint)

            // Liseré fin
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = density * 1f
            paint.color = if (isHigh) {
                if (isDark) Color.argb(90, 16, 185, 129) else Color.argb(120, 16, 185, 129)
            } else {
                if (isDark) Color.argb(90, 2, 132, 199) else Color.argb(120, 2, 132, 199)
            }
            canvas.drawCircle(half, half, radius, paint)

            // Dessin flèche
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = density * 2.2f
            paint.strokeCap = Paint.Cap.ROUND
            paint.strokeJoin = Paint.Join.ROUND
            paint.color = if (isHigh) {
                Color.parseColor("#10B981")
            } else {
                Color.parseColor("#0284C7")
            }

            val arrowH = px * 0.44f
            val arrowW = px * 0.28f
            val shaftTop = half - arrowH / 2f
            val shaftBottom = half + arrowH / 2f

            if (isHigh) {
                canvas.drawLine(half, shaftBottom, half, shaftTop, paint)
                canvas.drawLine(half - arrowW, shaftTop + arrowW, half, shaftTop, paint)
                canvas.drawLine(half + arrowW, shaftTop + arrowW, half, shaftTop, paint)
            } else {
                canvas.drawLine(half, shaftTop, half, shaftBottom, paint)
                canvas.drawLine(half - arrowW, shaftBottom - arrowW, half, shaftBottom, paint)
                canvas.drawLine(half + arrowW, shaftBottom - arrowW, half, shaftBottom, paint)
            }

            return bitmap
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
