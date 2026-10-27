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
            if (PrayerWidgetAvailability.isUnavailable(rawJson)) {
                return PrayerWidgetAvailability.buildViews(context, rawJson)
            }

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
                val pillTextColor = Color.parseColor("#F2E7D2")
                val primaryTextColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
                val subMutedColor = if (isDark) Color.parseColor("#8E887E") else Color.parseColor("#6B6660")
                val cyanColor = if (isDark) Color.parseColor("#38BDF8") else Color.parseColor("#0284C7")
                val emeraldColor = if (isDark) Color.parseColor("#46A081") else Color.parseColor("#00798E")

                views.setImageViewBitmap(R.id.widget_full_location, WidgetTypographyRenderer.createTextBitmap(context, "Grand Yoff", 10.5f, pillTextColor, WidgetTypographyRenderer.getOutfitBold(context)))
                views.setImageViewBitmap(R.id.widget_full_dates, WidgetTypographyRenderer.createTextBitmap(context, "Wal-Asr", 9.5f, pillTextColor, WidgetTypographyRenderer.getOutfitBold(context)))
                views.setTextColor(R.id.widget_full_refresh_btn, pillTextColor)

                views.setViewVisibility(R.id.widget_full_weather_icon, View.GONE)
                views.setImageViewBitmap(R.id.widget_full_temp, WidgetTypographyRenderer.createTextBitmap(context, "--°", 38f, primaryTextColor, WidgetTypographyRenderer.getOutfitBlack(context)))
                views.setImageViewBitmap(R.id.widget_full_condition, WidgetTypographyRenderer.createTextBitmap(context, "Données météo indisponibles", 14.5f, cyanColor, WidgetTypographyRenderer.getOutfitBold(context)))
                views.setViewVisibility(R.id.widget_full_feels_like, View.GONE)
                views.setImageViewBitmap(R.id.widget_full_next_label, WidgetTypographyRenderer.createTextBitmap(context, "PROCHAINE PRIÈRE", 10.5f, subMutedColor, WidgetTypographyRenderer.getOutfitBold(context), letterSpacing = 0.05f))
                views.setImageViewBitmap(R.id.widget_full_next_name_fr, WidgetTypographyRenderer.createTextBitmap(context, "Fajr", 24f, primaryTextColor, WidgetTypographyRenderer.getOutfitBlack(context)))
                views.setImageViewBitmap(R.id.widget_full_next_name_ar, WidgetTypographyRenderer.createTextBitmap(context, "الفجر", 22f, emeraldColor, WidgetTypographyRenderer.getKfgqpc(context)))
                views.setImageViewBitmap(R.id.widget_full_next_time, WidgetTypographyRenderer.createTextBitmap(context, "--:--", 26f, emeraldColor, WidgetTypographyRenderer.getOutfitBlack(context)))
                views.setImageViewBitmap(R.id.widget_full_countdown, WidgetTypographyRenderer.createTextBitmap(context, "Ouvrir l'application", 12.5f, Color.parseColor("#CFAE68"), WidgetTypographyRenderer.getOutfitBold(context)))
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
                val isBordeaux = goldTheme == "bordeaux"
                val isCafe = goldTheme == "cafe"
                val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref, json)
                applyTheme(views, isDark, opacityVal, isBordeaux, isCafe, context)

                val language = json.optString("language", "fr").lowercase()
                val isAr = (language == "ar")
                val cityName = WidgetTypographyRenderer.localizeCity(json.optString("cityName", "Grand Yoff"), language)
                val widgetDates = WidgetTypographyRenderer.formatDigitsForLang(json.optString("widgetDates", json.optString("hijriDate", "")), language)

                // Tokens de couleurs officiels Wal-Asr
                val primaryTextColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
                val emeraldColor = if (isDark) Color.parseColor("#46A081") else if (isCafe) Color.parseColor("#6F4E37") else if (isBordeaux) Color.parseColor("#7F1734") else Color.parseColor("#00798E")
                val cyanColor = if (isDark) Color.parseColor("#38BDF8") else Color.parseColor("#0284C7")
                val goldColor = Color.parseColor("#CFAE68")
                val mutedTextColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
                val subMutedColor = if (isDark) Color.parseColor("#8E887E") else Color.parseColor("#6B6660")
                val pillTextColor = Color.parseColor("#F2E7D2")

                // 1. Header Pills (Localisation à gauche, Dates à droite)
                views.setImageViewBitmap(
                    R.id.widget_full_location,
                    WidgetTypographyRenderer.createTextBitmap(context, cityName, 10.5f, pillTextColor, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_full_dates,
                    WidgetTypographyRenderer.createTextBitmap(context, widgetDates, 9.5f, pillTextColor, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setTextColor(R.id.widget_full_refresh_btn, pillTextColor)

                // 2. Weather Section (Miroir exact de la carte météo de l'application)
                val weatherAvailable = json.optBoolean("weatherAvailable", true)
                val rawWeatherTemp = json.optString("weatherTemp", if (weatherAvailable) "—°" else "—°")
                val weatherTemp = WidgetTypographyRenderer.formatDigitsForLang(rawWeatherTemp, language)
                val weatherCondition = json.optString("weatherCondition", if (language == "ar") "بيانات الطقس غير متاحة" else if (language == "en") "Weather data unavailable" else "Données météo indisponibles")
                val rawWeatherFeelsLike = json.optString("weatherFeelsLike", "")
                val weatherFeelsLike = WidgetTypographyRenderer.formatDigitsForLang(rawWeatherFeelsLike, language)

                val weatherCode = json.optInt("weatherCode", -1)
                val isDay = json.optBoolean("isDay", false)
                if (weatherAvailable) {
                    val lottieWeatherName = LottieWidgetHelper.resolveWeatherLottieName(weatherCode, isDay)
                    val weatherBmp = LottieWidgetHelper.renderLottieBitmap(context, lottieWeatherName, 280)
                        ?: LottieWidgetHelper.renderLottieBitmap(context, if (isDay) "clear-day" else "clear-night", 280)
                    if (weatherBmp != null) {
                        views.setImageViewBitmap(R.id.widget_full_weather_icon, weatherBmp)
                    }
                    views.setViewVisibility(R.id.widget_full_weather_icon, View.VISIBLE)
                } else {
                    views.setViewVisibility(R.id.widget_full_weather_icon, View.GONE)
                }

                views.setImageViewBitmap(
                    R.id.widget_full_temp,
                    WidgetTypographyRenderer.createTextBitmap(context, weatherTemp, 38f, primaryTextColor, WidgetTypographyRenderer.getOutfitBlack(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_full_condition,
                    WidgetTypographyRenderer.createTextBitmap(context, weatherCondition, 14.5f, cyanColor, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_full_feels_like,
                    WidgetTypographyRenderer.createTextBitmap(context, weatherFeelsLike, 11.5f, subMutedColor, WidgetTypographyRenderer.getOutfitMedium(context))
                )

                val weatherMinMax = if (weatherAvailable) json.optString("weatherTodayMinMax", "") else ""
                val rawDisplayMinMax = if (weatherMinMax.isNotEmpty()) {
                    weatherMinMax
                } else {
                    val minT = json.optInt("weatherMinTemp", -1)
                    val maxT = json.optInt("weatherMaxTemp", -1)
                    if (minT != 0 || maxT != 0) {
                        val prefix = if (language == "ar") "اليوم" else if (language == "en") "Today" else "Auj."
                        "$prefix $minT° / $maxT°"
                    } else {
                        ""
                    }
                }
                val displayMinMax = WidgetTypographyRenderer.formatDigitsForLang(rawDisplayMinMax, language)
                if (displayMinMax.isNotEmpty()) {
                    views.setImageViewBitmap(
                        R.id.widget_full_min_max,
                        WidgetTypographyRenderer.createTextBitmap(context, displayMinMax, 11f, subMutedColor, WidgetTypographyRenderer.getOutfitMedium(context))
                    )
                    views.setViewVisibility(R.id.widget_full_min_max, android.view.View.VISIBLE)
                } else {
                    views.setViewVisibility(R.id.widget_full_min_max, android.view.View.GONE)
                }

                // 3. Pastilles Métriques Météo (Humidité, Vent, Visibilité, Pression, Précipitations)
                val humidityVal = json.optInt("weatherHumidity", -1)
                val windVal = json.optInt("weatherWind", -1)
                val visVal = json.optInt("weatherVisibility", -1)
                val pressureVal = json.optInt("weatherPressure", -1)
                val rainVal = json.optInt("weatherPrecip", -1)

                val humidityStr = if (!weatherAvailable) "💧 —" else if (isAr) "💧 ${WidgetTypographyRenderer.toArabicDigits(humidityVal.toString())}٪" else "💧 $humidityVal%"
                val windStr = if (!weatherAvailable) "💨 —" else if (isAr) "💨 ${WidgetTypographyRenderer.toArabicDigits(windVal.toString())} كم/س" else "💨 $windVal km/h"
                val visStr = if (!weatherAvailable) "👁 —" else if (isAr) "👁 ${WidgetTypographyRenderer.toArabicDigits(visVal.toString())} كم" else "👁 $visVal km"
                val pressureStr = if (!weatherAvailable) "⏲ —" else if (isAr) "⏲ ${WidgetTypographyRenderer.toArabicDigits(pressureVal.toString())} هـ.با" else "⏲ $pressureVal hPa"
                val rainStr = if (!weatherAvailable) "☂ —" else if (isAr) "☂ ${WidgetTypographyRenderer.toArabicDigits(rainVal.toString())}٪" else "☂ $rainVal%"

                views.setImageViewBitmap(
                    R.id.widget_full_metric_humidity,
                    WidgetTypographyRenderer.createTextBitmap(context, humidityStr, 9.5f, mutedTextColor, WidgetTypographyRenderer.getOutfitMedium(context), align = Paint.Align.CENTER)
                )
                views.setImageViewBitmap(
                    R.id.widget_full_metric_wind,
                    WidgetTypographyRenderer.createTextBitmap(context, windStr, 9.5f, mutedTextColor, WidgetTypographyRenderer.getOutfitMedium(context), align = Paint.Align.CENTER)
                )
                views.setImageViewBitmap(
                    R.id.widget_full_metric_visibility,
                    WidgetTypographyRenderer.createTextBitmap(context, visStr, 9.5f, mutedTextColor, WidgetTypographyRenderer.getOutfitMedium(context), align = Paint.Align.CENTER)
                )
                views.setImageViewBitmap(
                    R.id.widget_full_metric_pressure,
                    WidgetTypographyRenderer.createTextBitmap(context, pressureStr, 9.5f, mutedTextColor, WidgetTypographyRenderer.getOutfitMedium(context), align = Paint.Align.CENTER)
                )
                views.setImageViewBitmap(
                    R.id.widget_full_metric_rain,
                    WidgetTypographyRenderer.createTextBitmap(context, rainStr, 9.5f, mutedTextColor, WidgetTypographyRenderer.getOutfitMedium(context), align = Paint.Align.CENTER)
                )

                // 3b. Pastilles Métriques Thermiques & Ciel (Point de rosée, Sol 0 cm, Couverture nuageuse)
                val dewPointStr = if (weatherAvailable) WidgetTypographyRenderer.formatDigitsForLang(json.optString("weatherDewPointStr", "💧 Rosée --°"), language) else "💧 —"
                val soilTempStr = if (weatherAvailable) WidgetTypographyRenderer.formatDigitsForLang(json.optString("weatherSoilTempStr", "🌡️ Sol --°"), language) else "🌡️ —"
                val cloudCoverStr = if (weatherAvailable) WidgetTypographyRenderer.formatDigitsForLang(json.optString("weatherCloudCoverStr", "☁️ Nuages --%"), language) else "☁️ —"

                views.setImageViewBitmap(
                    R.id.widget_full_metric_dew_point,
                    WidgetTypographyRenderer.createTextBitmap(context, dewPointStr, 9.5f, mutedTextColor, WidgetTypographyRenderer.getOutfitMedium(context), align = Paint.Align.CENTER)
                )
                views.setImageViewBitmap(
                    R.id.widget_full_metric_soil_temp,
                    WidgetTypographyRenderer.createTextBitmap(context, soilTempStr, 9.5f, mutedTextColor, WidgetTypographyRenderer.getOutfitMedium(context), align = Paint.Align.CENTER)
                )
                views.setImageViewBitmap(
                    R.id.widget_full_metric_cloud_cover,
                    WidgetTypographyRenderer.createTextBitmap(context, cloudCoverStr, 9.5f, mutedTextColor, WidgetTypographyRenderer.getOutfitMedium(context), align = Paint.Align.CENTER)
                )

                // 4. Section Prochaine Prière (Miroir exact de PrayerHeroCard)
                val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)

                if (dynamicState.activeHeader.isEmpty()) {
                    views.setViewVisibility(R.id.widget_full_next_label, View.GONE)
                } else {
                    views.setViewVisibility(R.id.widget_full_next_label, View.VISIBLE)
                    views.setImageViewBitmap(
                        R.id.widget_full_next_label,
                        WidgetTypographyRenderer.createTextBitmap(context, dynamicState.activeHeader, 10.5f, subMutedColor, WidgetTypographyRenderer.getOutfitBold(context), letterSpacing = 0.05f)
                    )
                }
                views.setImageViewBitmap(
                    R.id.widget_full_countdown,
                    WidgetTypographyRenderer.createTextBitmap(context, WidgetTypographyRenderer.formatDigitsForLang(dynamicState.countdownText, language), 12.5f, goldColor, WidgetTypographyRenderer.getOutfitBold(context))
                )

                val prayerNameFr = dynamicState.activeName
                val prayerNameAr = dynamicState.activeNameAr.ifEmpty { json.optString("nextPrayerNameAr", "") }

                val isLongName = prayerNameFr.length > 9 || prayerNameFr.contains(" ")
                val nameFrSize = if (isLongName) 17f else 24f
                val nameArSize = if (isLongName) 15f else 22f
                val timeSize = if (isLongName) 21f else 26f

                views.setImageViewBitmap(
                    R.id.widget_full_next_name_fr,
                    WidgetTypographyRenderer.createTextBitmap(context, prayerNameFr, nameFrSize, primaryTextColor, WidgetTypographyRenderer.getOutfitBlack(context))
                )
                if (isAr) {
                    views.setViewVisibility(R.id.widget_full_next_name_ar, View.GONE)
                } else {
                    views.setViewVisibility(R.id.widget_full_next_name_ar, View.VISIBLE)
                    views.setImageViewBitmap(
                        R.id.widget_full_next_name_ar,
                        WidgetTypographyRenderer.createTextBitmap(context, prayerNameAr, nameArSize, emeraldColor, WidgetTypographyRenderer.getKfgqpc(context))
                    )
                }
                views.setImageViewBitmap(
                    R.id.widget_full_next_time,
                    WidgetTypographyRenderer.createTextBitmap(context, WidgetTypographyRenderer.formatTimeForLang(dynamicState.activeTime, language), timeSize, emeraldColor, WidgetTypographyRenderer.getOutfitBlack(context))
                )

                // Curseur de progression dynamique
                views.setProgressBar(R.id.widget_full_progress_bar_dark, 100, dynamicState.dynamicProgressPercent, false)
                views.setProgressBar(R.id.widget_full_progress_bar_light, 100, dynamicState.dynamicProgressPercent, false)
                views.setProgressBar(R.id.widget_full_progress_bar_bordeaux_light, 100, dynamicState.dynamicProgressPercent, false)
                views.setProgressBar(R.id.widget_full_progress_bar_cafe_light, 100, dynamicState.dynamicProgressPercent, false)

                views.setImageViewBitmap(
                    R.id.widget_full_prev_prayer,
                    WidgetTypographyRenderer.createTextBitmap(context, WidgetTypographyRenderer.formatDigitsForLang(dynamicState.previousPrayerSummary, language), 11f, subMutedColor, WidgetTypographyRenderer.getOutfitMedium(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_full_progress_text,
                    WidgetTypographyRenderer.createTextBitmap(context, WidgetTypographyRenderer.formatDigitsForLang(dynamicState.progressPercentText, language), 11f, subMutedColor, WidgetTypographyRenderer.getOutfitMedium(context))
                )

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

        private fun applyTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int, isBordeaux: Boolean = false, isCafe: Boolean = false, context: Context? = null) {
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
                    if (context != null) getDrawableRes(context, "widget_pill_gold_dark", R.drawable.widget_pill_gold_dark) else R.drawable.widget_pill_gold_dark
                } else {
                    if (context != null) getDrawableRes(context, "widget_pill_cafe_light", R.drawable.widget_pill_cafe_light) else R.drawable.widget_pill_cafe_light
                }
            } else if (isBordeaux) {
                if (isDark) {
                    if (context != null) getDrawableRes(context, "widget_pill_gold_dark", R.drawable.widget_pill_gold_dark) else R.drawable.widget_pill_gold_dark
                } else {
                    if (context != null) getDrawableRes(context, "widget_pill_bordeaux_light", R.drawable.widget_pill_bordeaux_light) else R.drawable.widget_pill_bordeaux_light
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
            views.setTextColor(R.id.widget_full_refresh_btn, Color.parseColor("#F2E7D2"))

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

            val dividerColor = if (isDark) Color.parseColor("#2E323B") else Color.parseColor("#EDE8DF")
            val pillTextColor = Color.parseColor("#F2E7D2")

            // Top Header refresh button (seul TextView restant)
            views.setTextColor(R.id.widget_full_refresh_btn, pillTextColor)
            views.setInt(R.id.widget_full_divider, "setColorFilter", dividerColor)

            // Curseur de progression selon le thème
            if (isDark) {
                views.setViewVisibility(R.id.widget_full_progress_bar_dark, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_full_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_bordeaux_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_cafe_light, android.view.View.GONE)
            } else if (isCafe) {
                views.setViewVisibility(R.id.widget_full_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_bordeaux_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_cafe_light, android.view.View.VISIBLE)
            } else if (isBordeaux) {
                views.setViewVisibility(R.id.widget_full_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_bordeaux_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_full_progress_bar_cafe_light, android.view.View.GONE)
            } else {
                views.setViewVisibility(R.id.widget_full_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_full_progress_bar_bordeaux_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_full_progress_bar_cafe_light, android.view.View.GONE)
            }
        }
    }
}
