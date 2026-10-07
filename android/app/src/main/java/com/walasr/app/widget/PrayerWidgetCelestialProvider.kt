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
import java.util.Calendar

/**
 * PrayerWidgetCelestialProvider — Grand Dashboard Céleste & Prières (Format 4x4).
 * Combine :
 *  - En haut : La Bannière Céleste Dynamique (rendue en temps réel selon la position du soleil, météo et dunes)
 *  - Au centre : Météo en direct (28° Ciel dégagé) + Prochaine prière & compte à rebours interactif
 *  - En bas : Grille horizontale complète des 6 horaires de prière avec mise en avant de la prière active.
 */
class PrayerWidgetCelestialProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        val density = context.resources.displayMetrics.density
        for (appWidgetId in appWidgetIds) {
            val options = appWidgetManager.getAppWidgetOptions(appWidgetId)
            val minWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 280)
            val maxHeightDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 250)
            val targetW = (minWidthDp * density).toInt().coerceIn(400, 1400)
            val targetH = ((maxHeightDp * 0.58f) * density).toInt().coerceIn(240, 600)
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
        val maxHeightDp = newOptions.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 250)
        val targetW = (minWidthDp * density).toInt().coerceIn(400, 1400)
        val targetH = ((maxHeightDp * 0.58f) * density).toInt().coerceIn(240, 600)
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
                    val minWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 280)
                    val maxHeightDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 250)
                    val targetW = (minWidthDp * density).toInt().coerceIn(400, 1400)
                    val targetH = ((maxHeightDp * 0.58f) * density).toInt().coerceIn(240, 600)
                    val views = buildViews(context, targetW, targetH)
                    mgr.updateAppWidget(id, views)
                }
            }
        }

        fun buildViews(context: Context, targetWidth: Int = 800, targetHeight: Int = 360): RemoteViews {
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
                    val isRoseGold = goldTheme == "rose_gold"
                    val isCafe = goldTheme == "cafe" || goldTheme == "soft_pink"
                    val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref, json)
                    applyCardTheme(views, isDark, opacityVal, isRoseGold, isCafe)

                    val cityName = json.optString("cityName", "—")
                    val widgetDates = json.optString("widgetDates", json.optString("hijriDate", "—"))
                    val language = json.optString("language", "fr").lowercase()

                    views.setTextViewText(R.id.widget_celestial_location, cityName)
                    views.setTextViewText(R.id.widget_celestial_dates, widgetDates)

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

                    // 4. Météo en direct & Icône Lottie Meteocons
                    val weatherTemp = json.optString("weatherTemp", "")
                    val weatherCondition = json.optString("weatherCondition", "")
                    val weatherFeelsLike = json.optString("weatherFeelsLike", "")
                    val weatherMinMax = json.optString("weatherTodayMinMax", "")

                    views.setTextViewText(R.id.widget_celestial_temp, if (weatherTemp.isNotEmpty()) weatherTemp else "—°")
                    views.setTextViewText(R.id.widget_celestial_condition, weatherCondition)
                    views.setTextViewText(R.id.widget_celestial_feels_like, weatherFeelsLike)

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
                        views.setTextViewText(R.id.widget_celestial_min_max, displayMinMax)
                        views.setViewVisibility(R.id.widget_celestial_min_max, android.view.View.VISIBLE)
                    } else {
                        views.setViewVisibility(R.id.widget_celestial_min_max, android.view.View.GONE)
                    }

                    val weatherCode = json.optInt("weatherCode", 800)
                    val isDayWeather = json.optBoolean("isDay", !isNight)
                    val lottieWeatherName = LottieWidgetHelper.resolveWeatherLottieName(weatherCode, isDayWeather)
                    val weatherBmp = LottieWidgetHelper.renderLottieBitmap(context, lottieWeatherName, 180)
                        ?: LottieWidgetHelper.renderLottieBitmap(context, if (isDayWeather) "clear-day" else "clear-night", 180)
                    if (weatherBmp != null) {
                        views.setImageViewBitmap(R.id.widget_celestial_weather_icon, weatherBmp)
                    }

                    // 5. Prochaine Prière & Progression recalculée en temps réel
                    val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)
                    nextAlarmDelay = dynamicState.millisUntilNext

                    views.setTextViewText(R.id.widget_celestial_next_label, dynamicState.activeHeader)
                    views.setTextViewText(R.id.widget_celestial_next_name, dynamicState.activeName)
                    views.setTextViewText(R.id.widget_celestial_next_time, dynamicState.activeTime)
                    views.setTextViewText(R.id.widget_celestial_countdown, dynamicState.countdownText)

                    // Curseur de progression en direct (entre prière passée et future) & Libellés
                    views.setProgressBar(R.id.widget_celestial_progress_bar_dark, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_celestial_progress_bar_light, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_celestial_progress_bar_terracotta_light, 100, dynamicState.dynamicProgressPercent, false)
                    views.setProgressBar(R.id.widget_celestial_progress_bar_cafe_light, 100, dynamicState.dynamicProgressPercent, false)
                    views.setTextViewText(R.id.widget_celestial_progress_sub, dynamicState.previousPrayerSummary)
                    views.setTextViewText(R.id.widget_celestial_progress_percent, dynamicState.progressPercentText)

                    // 6. Horaires des 5 Prières canoniques & Chourouq
                    val times = json.optJSONObject("times")
                    views.setTextViewText(R.id.time_celestial_fajr, times?.optString("fajr", "--:--") ?: "--:--")
                    views.setTextViewText(R.id.time_celestial_sunrise, times?.optString("sunrise", "--:--") ?: "--:--")
                    views.setTextViewText(R.id.time_celestial_dhuhr, times?.optString("dhuhr", "--:--") ?: "--:--")
                    views.setTextViewText(R.id.time_celestial_asr, times?.optString("asr", "--:--") ?: "--:--")
                    views.setTextViewText(R.id.time_celestial_maghrib, times?.optString("maghrib", "--:--") ?: "--:--")
                    views.setTextViewText(R.id.time_celestial_isha, times?.optString("isha", "--:--") ?: "--:--")

                    val labels = json.optJSONObject("prayerLabels")
                    if (labels != null) {
                        views.setTextViewText(R.id.name_celestial_fajr, labels.optString("fajr", "Fajr"))
                        views.setTextViewText(R.id.name_celestial_sunrise, labels.optString("sunrise", "Chourouq"))
                        views.setTextViewText(R.id.name_celestial_dhuhr, labels.optString("dhuhr", "Dhouhr"))
                        views.setTextViewText(R.id.name_celestial_asr, labels.optString("asr", "Asr"))
                        views.setTextViewText(R.id.name_celestial_maghrib, labels.optString("maghrib", "Maghrib"))
                        views.setTextViewText(R.id.name_celestial_isha, labels.optString("isha", "Icha"))
                    }

                    highlightActivePrayerCell(views, dynamicState.activeKey, isDark, isRoseGold, isCafe)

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
                    views.setTextViewText(R.id.widget_celestial_location, "Wal-Asr")
                    views.setTextViewText(R.id.widget_celestial_dates, "—")
                    views.setTextViewText(R.id.widget_celestial_temp, "—°")
                    val weatherBmp = LottieWidgetHelper.renderLottieBitmap(context, "clear-day", 180)
                    if (weatherBmp != null) {
                        views.setImageViewBitmap(R.id.widget_celestial_weather_icon, weatherBmp)
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
            } finally {
                // Chaîne d'alarmes protégée : toujours réarmée même en cas d'erreur de parsing
                PrayerWidgetUpdater.scheduleNextAlarm(context, nextAlarmDelay)
            }

            return views
        }

        private fun applyCardTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int, isRoseGold: Boolean = false, isCafe: Boolean = false) {
            val cardRes = if (isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light
            views.setImageViewResource(R.id.widget_celestial_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_celestial_card, "setImageAlpha", alpha255)

            val pillRes = if (isCafe) {
                if (isDark) R.drawable.widget_pill_rosegold_dark else R.drawable.widget_pill_cafe_light
            } else if (isRoseGold) {
                if (isDark) R.drawable.widget_pill_rosegold_dark else R.drawable.widget_pill_rosegold_light
            } else {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_gold_light
            }
            views.setInt(R.id.widget_celestial_location_pill, "setBackgroundResource", pillRes)
            views.setInt(R.id.widget_celestial_dates_pill, "setBackgroundResource", pillRes)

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
            views.setInt(R.id.widget_celestial_next_strip, "setBackgroundResource", nextStripRes)

            val nextLabelColor = if (isDark) Color.parseColor("#A7F3D0") else if (isCafe) Color.parseColor("#6F4E37") else if (isRoseGold) Color.parseColor("#7F1734") else Color.parseColor("#0F4D44")
            val nextNameColor = if (isDark) Color.WHITE else if (isCafe) Color.parseColor("#6F4E37") else if (isRoseGold) Color.parseColor("#7F1734") else Color.parseColor("#0F4D44")
            val nextTimeColor = if (isDark) Color.parseColor("#F2E7D2") else if (isCafe) Color.parseColor("#6F4E37") else if (isRoseGold) Color.parseColor("#7F1734") else Color.parseColor("#00798E")
            val countdownColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")

            views.setTextColor(R.id.widget_celestial_next_label, nextLabelColor)
            views.setTextColor(R.id.widget_celestial_next_name, nextNameColor)
            views.setTextColor(R.id.widget_celestial_next_time, nextTimeColor)
            views.setTextColor(R.id.widget_celestial_countdown, countdownColor)

            views.setTextColor(R.id.widget_celestial_progress_sub, subMutedColor)
            views.setTextColor(R.id.widget_celestial_progress_percent, subMutedColor)

            // Textes météo sur la bannière céleste
            val bannerMutedColor = if (isDark) Color.parseColor("#CBD5E1") else Color.parseColor("#E2E8F0")
            views.setTextColor(R.id.widget_celestial_feels_like, if (isDark) Color.parseColor("#E2E8F0") else Color.parseColor("#F1F5F9"))
            views.setTextColor(R.id.widget_celestial_min_max, bannerMutedColor)

            // Curseur de progression selon le thème
            if (isDark) {
                views.setViewVisibility(R.id.widget_celestial_progress_bar_dark, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_terracotta_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_cafe_light, android.view.View.GONE)
            } else if (isCafe) {
                views.setViewVisibility(R.id.widget_celestial_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_terracotta_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_cafe_light, android.view.View.VISIBLE)
            } else if (isRoseGold) {
                views.setViewVisibility(R.id.widget_celestial_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_terracotta_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_cafe_light, android.view.View.GONE)
            } else {
                views.setViewVisibility(R.id.widget_celestial_progress_bar_dark, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_light, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_terracotta_light, android.view.View.GONE)
                views.setViewVisibility(R.id.widget_celestial_progress_bar_cafe_light, android.view.View.GONE)
            }

            val dividerColor = if (isDark) Color.parseColor("#2E323B") else Color.parseColor("#EDE8DF")
            views.setInt(R.id.widget_celestial_divider, "setColorFilter", dividerColor)

            // Labels prières du bas (5 prières & Chourouq)
            views.setTextColor(R.id.name_celestial_fajr, subMutedColor)
            views.setTextColor(R.id.name_celestial_sunrise, subMutedColor)
            views.setTextColor(R.id.name_celestial_dhuhr, subMutedColor)
            views.setTextColor(R.id.name_celestial_asr, subMutedColor)
            views.setTextColor(R.id.name_celestial_maghrib, subMutedColor)
            views.setTextColor(R.id.name_celestial_isha, subMutedColor)

            views.setTextColor(R.id.time_celestial_fajr, primaryTextColor)
            views.setTextColor(R.id.time_celestial_sunrise, primaryTextColor)
            views.setTextColor(R.id.time_celestial_dhuhr, primaryTextColor)
            views.setTextColor(R.id.time_celestial_asr, primaryTextColor)
            views.setTextColor(R.id.time_celestial_maghrib, primaryTextColor)
            views.setTextColor(R.id.time_celestial_isha, primaryTextColor)
        }

        private fun highlightActivePrayerCell(
            views: RemoteViews,
            activeKey: String,
            isDark: Boolean = true,
            isRoseGold: Boolean = false,
            isCafe: Boolean = false
        ) {
            val cells = mapOf(
                "fajr" to Triple(R.id.cell_celestial_fajr, R.id.name_celestial_fajr, R.id.time_celestial_fajr),
                "sunrise" to Triple(R.id.cell_celestial_sunrise, R.id.name_celestial_sunrise, R.id.time_celestial_sunrise),
                "dhuhr" to Triple(R.id.cell_celestial_dhuhr, R.id.name_celestial_dhuhr, R.id.time_celestial_dhuhr),
                "asr" to Triple(R.id.cell_celestial_asr, R.id.name_celestial_asr, R.id.time_celestial_asr),
                "maghrib" to Triple(R.id.cell_celestial_maghrib, R.id.name_celestial_maghrib, R.id.time_celestial_maghrib),
                "isha" to Triple(R.id.cell_celestial_isha, R.id.name_celestial_isha, R.id.time_celestial_isha)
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
    }
}
