package com.walasr.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.Paint
import android.widget.RemoteViews
import android.view.View
import com.walasr.app.MainActivity
import com.walasr.app.R
import org.json.JSONObject
import java.util.Calendar

/**
 * PrayerWidgetCelestialProvider — Grand Dashboard Céleste & Prières (Format 4x4).
 * Combine :
 *  - En haut : La Bannière Céleste Dynamique (rendue en temps réel selon la position du soleil, météo et dunes)
 *  - Au centre : Météo en direct (28° Ciel dégagé) + Prochaine prière & compte à rebours interactif
 *  - En bas : Grille horizontale complète des 6 horaires de prière avec mise en avant de la prière active.
 *
 * Utilise WidgetTypographyRenderer pour afficher l'ensemble des textes dans la typographie
 * officielle Wal-Asr (Outfit Black, Bold, SemiBold, Medium) sur tous les launchers Android.
 */
class PrayerWidgetCelestialProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        val density = context.resources.displayMetrics.density
        for (appWidgetId in appWidgetIds) {
            val options = appWidgetManager.getAppWidgetOptions(appWidgetId)
            val minWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 340)
            val bannerWidthDp = (minWidthDp - 18f).coerceAtLeast(260f)
            val bannerAspect = bannerWidthDp / 146f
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
        val bannerAspect = bannerWidthDp / 146f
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
            intent.action == ACTION_REFRESH_CELESTIAL ||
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
        const val ACTION_REFRESH_CELESTIAL = "com.walasr.app.widget.ACTION_REFRESH_CELESTIAL"
        const val ACTION_REFRESH = "com.walasr.app.widget.ACTION_REFRESH"

        fun requestUpdate(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val cn = ComponentName(context, PrayerWidgetCelestialProvider::class.java)
            val ids = mgr.getAppWidgetIds(cn)
            val density = context.resources.displayMetrics.density
            if (ids.isNotEmpty()) {
                for (id in ids) {
                    val options = mgr.getAppWidgetOptions(id)
                    val minWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 340)
                    val bannerWidthDp = (minWidthDp - 18f).coerceAtLeast(260f)
                    val bannerAspect = bannerWidthDp / 146f
                    val targetW = Math.max((bannerWidthDp * density * 2f).toInt(), 1200)
                    val targetH = (targetW / bannerAspect).toInt()
                    val views = buildViews(context, targetW, targetH)
                    mgr.updateAppWidget(id, views)
                }
            }
        }

        fun buildViews(context: Context, targetWidth: Int = 1200, targetHeight: Int = 545): RemoteViews {
            val views = RemoteViews(context.packageName, R.layout.prayer_widget_celestial)
            val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            val rawJson = prefs.getString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, null)

            // 1. Clic global : ouvre l'application
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingLaunch = PendingIntent.getActivity(
                context,
                701,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_celestial_shell, pendingLaunch)

            // 2. Action de rafraîchissement manuel via le bouton ↻
            val refreshIntent = Intent(context, PrayerWidgetProvider::class.java).apply {
                action = PrayerWidgetProvider.ACTION_REFRESH
            }
            val pendingRefresh = PendingIntent.getBroadcast(
                context,
                702,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_celestial_refresh_btn, pendingRefresh)
            views.setOnClickPendingIntent(R.id.widget_celestial_location_pill, pendingRefresh)
            views.setOnClickPendingIntent(R.id.widget_celestial_location, pendingRefresh)

            var themePref = "auto"
            var opacityVal = 100
            var nextAlarmDelay = 15 * 60_000L

            val now = Calendar.getInstance()

            try {
                if (!rawJson.isNullOrEmpty()) {
                    val json = JSONObject(rawJson)

                    val widgetSettings = json.optJSONObject("widgetSettings")
                    val configCelestial = widgetSettings?.optJSONObject("prayerWidgetCelestial")
                    val configFull = widgetSettings?.optJSONObject("prayerWidgetFull")
                    val configMedium = widgetSettings?.optJSONObject("prayerWidget")

                    themePref = configCelestial?.optString("theme", "auto")
                        ?: configFull?.optString("theme", "auto")
                        ?: configMedium?.optString("theme", "auto") ?: "auto"

                    opacityVal = configCelestial?.optInt("opacity", 100)
                        ?: configFull?.optInt("opacity", 100)
                        ?: configMedium?.optInt("opacity", 100) ?: 100

                    val goldTheme = json.optString("goldTheme", "gold_24k")
                    val isBordeaux = goldTheme == "bordeaux"
                    val isCafe = goldTheme == "cafe"
                    val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref, json)
                    val colors = resolveThemeColors(isDark, isBordeaux, isCafe)
                    applyCardTheme(views, isDark, opacityVal, isBordeaux, isCafe)

                    val language = json.optString("language", "fr").lowercase()
                    val rawCity = json.optString("cityName", "Dakar")
                    val cityName = WidgetTypographyRenderer.localizeCity(rawCity, language)
                    val rawDates = json.optString("widgetDates", json.optString("hijriDate", "—"))
                    val widgetDates = WidgetTypographyRenderer.formatDigitsForLang(rawDates, language)

                    val creamWalAsr = Color.parseColor("#F2E7D2")
                    views.setImageViewBitmap(
                        R.id.widget_celestial_location,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            cityName,
                            10.5f,
                            creamWalAsr,
                            WidgetTypographyRenderer.getOutfitBold(context)
                        )
                    )
                    views.setImageViewBitmap(
                        R.id.widget_celestial_dates,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            widgetDates,
                            9.5f,
                            creamWalAsr,
                            WidgetTypographyRenderer.getOutfitBold(context)
                        )
                    )

                    // 3. Télémétrie astronomique & Rendu de la Bannière Céleste Dynamique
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
                    views.setImageViewBitmap(R.id.widget_celestial_banner, bannerBitmap)

                    // 4. Météo sur la bannière en Outfit officiel
                    val weatherTemp = json.optString("weatherTemp", "")
                    val weatherCondition = json.optString("weatherCondition", "")
                    val weatherFeelsLike = json.optString("weatherFeelsLike", "")
                    val weatherMinMax = json.optString("weatherTodayMinMax", "")

                    val displayTemp = WidgetTypographyRenderer.formatDigitsForLang(if (weatherTemp.isNotEmpty()) weatherTemp else "—°", language)
                    views.setImageViewBitmap(
                        R.id.widget_celestial_temp,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            displayTemp,
                            34f,
                            creamWalAsr,
                            WidgetTypographyRenderer.getOutfitBlack(context),
                            withShadow = true
                        )
                    )

                    val displayMinMax = if (weatherMinMax.isNotEmpty()) {
                        WidgetTypographyRenderer.formatDigitsForLang(weatherMinMax, language)
                    } else {
                        val minT = json.optInt("weatherMinTemp", 0)
                        val maxT = json.optInt("weatherMaxTemp", 0)
                        if (minT != 0 || maxT != 0) {
                            val prefix = if (language == "ar") "اليوم" else if (language == "en") "Today" else "Auj."
                            val formattedMin = WidgetTypographyRenderer.formatDigitsForLang("$minT°", language)
                            val formattedMax = WidgetTypographyRenderer.formatDigitsForLang("$maxT°", language)
                            "$prefix $formattedMin / $formattedMax"
                        } else {
                            ""
                        }
                    }

                    // Rendu unifié des 3 lignes avec interlignes serrés parfaits (1.8dp)
                    val weatherBlockBmp = WidgetTypographyRenderer.createWeatherBlockBitmap(
                        context = context,
                        condition = weatherCondition,
                        feelsLike = weatherFeelsLike,
                        minMax = displayMinMax,
                        feelsLikeColor = colors.feelsLikeColor,
                        minMaxColor = colors.minMaxColor
                    )
                    views.setImageViewBitmap(R.id.widget_celestial_condition, weatherBlockBmp)
                    views.setViewVisibility(R.id.widget_celestial_feels_like, android.view.View.GONE)
                    views.setViewVisibility(R.id.widget_celestial_min_max, android.view.View.GONE)

                    val weatherCode = json.optInt("weatherCode", 800)
                    val isDayWeather = json.optBoolean("isDay", !isNight)
                    val lottieWeatherName = LottieWidgetHelper.resolveWeatherLottieName(weatherCode, isDayWeather)
                    val weatherBmp = LottieWidgetHelper.renderLottieBitmap(context, lottieWeatherName, 240)
                        ?: LottieWidgetHelper.renderLottieBitmap(context, if (isDayWeather) "clear-day" else "clear-night", 240)
                    if (weatherBmp != null) {
                        views.setImageViewBitmap(R.id.widget_celestial_weather_icon, weatherBmp)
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

                    val isAr = language == "ar"
                    val metricList = if (isAr) {
                        arrayOf(
                            Pair(R.id.widget_celestial_metric_humidity, "💧 ${WidgetTypographyRenderer.toArabicDigits(humidityVal.toString())}٪"),
                            Pair(R.id.widget_celestial_metric_wind, "💨 ${WidgetTypographyRenderer.toArabicDigits(windVal.toString())} كم/س"),
                            Pair(R.id.widget_celestial_metric_visibility, "👁 ${WidgetTypographyRenderer.toArabicDigits(visVal.toString())} كم"),
                            Pair(R.id.widget_celestial_metric_pressure, "⏱ ${WidgetTypographyRenderer.toArabicDigits(pressureVal.toString())} هـ.با"),
                            Pair(R.id.widget_celestial_metric_rain, "☂ ${WidgetTypographyRenderer.toArabicDigits(rainVal.toString())}٪"),
                            Pair(R.id.widget_celestial_metric_dew_point, WidgetTypographyRenderer.toArabicDigits(dewPointStr)),
                            Pair(R.id.widget_celestial_metric_soil_temp, WidgetTypographyRenderer.toArabicDigits(soilTempStr)),
                            Pair(R.id.widget_celestial_metric_cloud_cover, WidgetTypographyRenderer.toArabicDigits(cloudCoverStr))
                        )
                    } else {
                        arrayOf(
                            Pair(R.id.widget_celestial_metric_humidity, "💧 $humidityVal%"),
                            Pair(R.id.widget_celestial_metric_wind, "💨 $windVal km/h"),
                            Pair(R.id.widget_celestial_metric_visibility, "👁 $visVal km"),
                            Pair(R.id.widget_celestial_metric_pressure, "⏱ $pressureVal hPa"),
                            Pair(R.id.widget_celestial_metric_rain, "☂ $rainVal%"),
                            Pair(R.id.widget_celestial_metric_dew_point, dewPointStr),
                            Pair(R.id.widget_celestial_metric_soil_temp, soilTempStr),
                            Pair(R.id.widget_celestial_metric_cloud_cover, cloudCoverStr)
                        )
                    }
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

                    // 6. Prochaine Prière & Progression recalculée en temps réel
                    val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)
                    nextAlarmDelay = dynamicState.millisUntilNext

                    if (dynamicState.activeHeader.isEmpty()) {
                        views.setViewVisibility(R.id.widget_celestial_next_label, View.GONE)
                        views.setViewVisibility(R.id.widget_celestial_next_dot, View.GONE)
                    } else {
                        views.setViewVisibility(R.id.widget_celestial_next_label, View.VISIBLE)
                        views.setViewVisibility(R.id.widget_celestial_next_dot, View.VISIBLE)
                        views.setImageViewBitmap(
                            R.id.widget_celestial_next_label,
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
                        R.id.widget_celestial_next_name,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            dynamicState.activeName,
                            11.5f,
                            colors.nextNameColor,
                            WidgetTypographyRenderer.getOutfitBold(context)
                        )
                    )
                    views.setImageViewBitmap(
                        R.id.widget_celestial_countdown,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            dynamicState.countdownText,
                            11.5f,
                            colors.countdownColor,
                            WidgetTypographyRenderer.getOutfitMedium(context)
                        )
                    )

                    // Curseur de progression en direct (sur la même ligne)
                    views.setProgressBar(R.id.widget_celestial_progress_bar_dark, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_celestial_progress_bar_light, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_celestial_progress_bar_bordeaux_light, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_celestial_progress_bar_cafe_light, 100, dynamicState.dynamicProgressPercent, false)

                    views.setImageViewBitmap(
                        R.id.widget_celestial_progress_sub,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            dynamicState.previousPrayerSummary,
                            8.5f,
                            colors.subMutedColor,
                            WidgetTypographyRenderer.getOutfitMedium(context)
                        )
                    )
                    views.setImageViewBitmap(
                        R.id.widget_celestial_progress_percent,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            dynamicState.progressPercentText,
                            8.5f,
                            colors.subMutedColor,
                            WidgetTypographyRenderer.getOutfitSemiBold(context)
                        )
                    )

                    // 6. Horaires des 5 Prières canoniques & Chourouq en Outfit véritable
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

                } else {
                    // Repli neutre si aucun payload n'a encore été écrit
                    val bannerBitmap = BannerWidgetRenderer.renderBannerBitmap(
                        context = context,
                        targetWidth = targetWidth,
                        targetHeight = targetHeight,
                        sunAlt = 25f,
                        isNight = false
                    )
                    views.setImageViewBitmap(R.id.widget_celestial_banner, bannerBitmap)

                    val defaultColors = resolveThemeColors(true, false, false)
                    views.setImageViewBitmap(
                        R.id.widget_celestial_location,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            "Wal-Asr",
                            10.5f,
                            defaultColors.primaryTextColor,
                            WidgetTypographyRenderer.getOutfitBold(context)
                        )
                    )
                    views.setImageViewBitmap(
                        R.id.widget_celestial_dates,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            "—",
                            9.5f,
                            defaultColors.primaryTextColor,
                            WidgetTypographyRenderer.getOutfitBold(context)
                        )
                    )
                    views.setImageViewBitmap(
                        R.id.widget_celestial_temp,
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
                        views.setImageViewBitmap(R.id.widget_celestial_weather_icon, weatherBmp)
                    }

                    val fallbackMetrics = arrayOf(
                        Pair(R.id.widget_celestial_metric_humidity, "💧 75%"),
                        Pair(R.id.widget_celestial_metric_wind, "💨 11 km/h"),
                        Pair(R.id.widget_celestial_metric_visibility, "👁 20 km"),
                        Pair(R.id.widget_celestial_metric_pressure, "⏱ 1009 hPa"),
                        Pair(R.id.widget_celestial_metric_rain, "☂ 0%"),
                        Pair(R.id.widget_celestial_metric_dew_point, "💧 Rosée 23°"),
                        Pair(R.id.widget_celestial_metric_soil_temp, "🌡️ Sol 32°"),
                        Pair(R.id.widget_celestial_metric_cloud_cover, "☁️ Nuages 43%")
                    )
                    for ((id, text) in fallbackMetrics) {
                        views.setImageViewBitmap(
                            id,
                            WidgetTypographyRenderer.createTextBitmap(
                                context,
                                text,
                                7.2f,
                                defaultColors.metricTextColor,
                                WidgetTypographyRenderer.getOutfitMedium(context),
                                align = Paint.Align.CENTER
                            )
                        )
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
                }
            } catch (e: Exception) {
                e.printStackTrace()
            } finally {
                // Chaîne d'alarmes protégée : toujours réarmée même en cas d'erreur de parsing
                PrayerWidgetUpdater.scheduleNextAlarm(context, nextAlarmDelay)
            }

            return views
        }

        data class CelestialThemeColors(
            val primaryTextColor: Int,
            val subMutedColor: Int,
            val themeAccentColor: Int,
            val nextLabelColor: Int,
            val nextNameColor: Int,
            val countdownColor: Int,
            val feelsLikeColor: Int,
            val minMaxColor: Int,
            val metricTextColor: Int
        )

        private fun resolveThemeColors(isDark: Boolean, isBordeaux: Boolean, isCafe: Boolean): CelestialThemeColors {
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
            val nextLabelColor = if (isDark) Color.parseColor("#A7F3D0") else if (isCafe) Color.parseColor("#6F4E37") else if (isBordeaux) Color.parseColor("#7F1734") else Color.parseColor("#0F4D44")
            val nextNameColor = if (isDark) Color.WHITE else if (isCafe) Color.parseColor("#6F4E37") else if (isBordeaux) Color.parseColor("#7F1734") else Color.parseColor("#0F4D44")
            val countdownColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val feelsLikeColor = if (isDark) Color.parseColor("#E2E8F0") else Color.parseColor("#F1F5F9")
            val minMaxColor = if (isDark) Color.parseColor("#CBD5E1") else Color.parseColor("#E2E8F0")
            val metricTextColor = if (isDark) Color.parseColor("#E2E8F0") else Color.parseColor("#334155")

            return CelestialThemeColors(
                primaryTextColor = primaryTextColor,
                subMutedColor = subMutedColor,
                themeAccentColor = themeAccentColor,
                nextLabelColor = nextLabelColor,
                nextNameColor = nextNameColor,
                countdownColor = countdownColor,
                feelsLikeColor = feelsLikeColor,
                minMaxColor = minMaxColor,
                metricTextColor = metricTextColor
            )
        }

        private fun applyCardTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int, isBordeaux: Boolean = false, isCafe: Boolean = false) {
            val cardRes = if (isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light
            views.setImageViewResource(R.id.widget_celestial_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_celestial_card, "setImageAlpha", alpha255)

            val pillRes = if (isCafe) {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_cafe_light
            } else if (isBordeaux) {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_bordeaux_light
            } else {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_gold_light
            }
            views.setInt(R.id.widget_celestial_location_pill, "setBackgroundResource", pillRes)
            views.setInt(R.id.widget_celestial_dates_pill, "setBackgroundResource", pillRes)

            // Pastilles météo atmosphériques (Row 1 & Row 2)
            val metricPillBg = if (isDark) R.drawable.widget_metric_pill_dark else R.drawable.widget_metric_pill_light
            val metricIds = intArrayOf(
                R.id.widget_celestial_metric_humidity,
                R.id.widget_celestial_metric_wind,
                R.id.widget_celestial_metric_visibility,
                R.id.widget_celestial_metric_pressure,
                R.id.widget_celestial_metric_rain,
                R.id.widget_celestial_metric_dew_point,
                R.id.widget_celestial_metric_soil_temp,
                R.id.widget_celestial_metric_cloud_cover
            )
            for (id in metricIds) {
                views.setInt(id, "setBackgroundResource", metricPillBg)
            }

            val nextStripRes = if (isDark) {
                R.drawable.widget_badge_emerald_dark
            } else if (isCafe) {
                R.drawable.widget_badge_cafe_light
            } else if (isBordeaux) {
                R.drawable.widget_badge_bordeaux_light
            } else {
                R.drawable.widget_badge_emerald_light
            }
            views.setInt(R.id.widget_celestial_next_strip, "setBackgroundResource", nextStripRes)

            // Curseur de progression selon le thème
            if (isDark) {
                views.setViewVisibility(R.id.widget_celestial_progress_bar_dark, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_bordeaux_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_cafe_light, android.view.View.GONE)
            } else if (isCafe) {
                views.setViewVisibility(R.id.widget_celestial_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_bordeaux_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_cafe_light, android.view.View.VISIBLE)
            } else if (isBordeaux) {
                views.setViewVisibility(R.id.widget_celestial_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_bordeaux_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_cafe_light, android.view.View.GONE)
            } else {
                views.setViewVisibility(R.id.widget_celestial_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_bordeaux_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_cafe_light, android.view.View.GONE)
            }

            val dividerColor = if (isDark) Color.parseColor("#2E323B") else Color.parseColor("#EDE8DF")
            views.setInt(R.id.widget_celestial_divider, "setColorFilter", dividerColor)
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
                PrayerCardInfo("fajr", R.id.cell_celestial_fajr, R.id.name_celestial_fajr, R.id.time_celestial_fajr, if (language == "ar") "الفجر" else "Fajr", "fajr"),
                PrayerCardInfo("sunrise", R.id.cell_celestial_sunrise, R.id.name_celestial_sunrise, R.id.time_celestial_sunrise, if (language == "ar") "الشروق" else if (language == "en") "Sunrise" else "Chourouq", "sunrise"),
                PrayerCardInfo("dhuhr", R.id.cell_celestial_dhuhr, R.id.name_celestial_dhuhr, R.id.time_celestial_dhuhr, dhuhrLabel, "dhuhr"),
                PrayerCardInfo("asr", R.id.cell_celestial_asr, R.id.name_celestial_asr, R.id.time_celestial_asr, if (language == "ar") "العصر" else "Asr", "asr"),
                PrayerCardInfo("maghrib", R.id.cell_celestial_maghrib, R.id.name_celestial_maghrib, R.id.time_celestial_maghrib, if (language == "ar") "المغرب" else "Maghrib", "maghrib"),
                PrayerCardInfo("isha", R.id.cell_celestial_isha, R.id.name_celestial_isha, R.id.time_celestial_isha, if (language == "ar") "العشاء" else if (language == "en") "Isha" else "Icha", "isha")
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
                val timeStr = WidgetTypographyRenderer.formatTimeForLang(times?.optString(item.labelKey, "--:--") ?: "--:--", language)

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
    }
}
