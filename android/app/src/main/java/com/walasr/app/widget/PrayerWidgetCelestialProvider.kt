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
        val views = buildViews(context)
        for (appWidgetId in appWidgetIds) {
            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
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
            if (ids.isNotEmpty()) {
                val views = buildViews(context)
                for (id in ids) {
                    mgr.updateAppWidget(id, views)
                }
            }
        }

        fun buildViews(context: Context): RemoteViews {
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

            // 2. Action de rafraîchissement manuel via le bouton ↻ agrandi et accessible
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

            var themePref = "auto"
            var opacityVal = 100

            val now = Calendar.getInstance()

            if (!rawJson.isNullOrEmpty()) {
                try {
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

                    val isDark = resolveIsDark(context, themePref)
                    applyCardTheme(views, isDark, opacityVal)

                    val cityName = json.optString("cityName", "Grand Yoff")
                    val widgetDates = json.optString("widgetDates", json.optString("hijriDate", "13 Rabia ath-Thani 1448"))
                    val language = json.optString("language", "fr").lowercase()

                    views.setTextViewText(R.id.widget_celestial_location, cityName)
                    views.setTextViewText(R.id.widget_celestial_dates, widgetDates)

                    // 3. Calcul de la hauteur solaire et Rendu de la Bannière Céleste Dynamique
                    val sunAlt = BannerWidgetRenderer.computeSunAltitude(now, json)
                    val isNight = sunAlt < -3f
                    val bannerBitmap = BannerWidgetRenderer.renderBannerBitmap(
                        context = context,
                        targetWidth = 800,
                        targetHeight = 360,
                        sunAlt = sunAlt,
                        isNight = isNight
                    )
                    views.setImageViewBitmap(R.id.widget_celestial_banner, bannerBitmap)

                    // 4. Météo en direct
                    val weatherTemp = json.optString("weatherTemp", "28°")
                    val weatherCondition = json.optString("weatherCondition", if (language == "ar") "صافٍ" else if (language == "en") "Clear" else "Ciel dégagé")
                    val weatherFeelsLike = json.optString("weatherFeelsLike", if (language == "ar") "المحسوسة 33°" else if (language == "en") "Feels like 33°" else "Ressenti 33°")

                    views.setTextViewText(R.id.widget_celestial_temp, weatherTemp)
                    views.setTextViewText(R.id.widget_celestial_condition, weatherCondition)
                    views.setTextViewText(R.id.widget_celestial_feels_like, weatherFeelsLike)

                    // 5. Prochaine Prière & Progression
                    val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)

                    views.setTextViewText(R.id.widget_celestial_next_label, dynamicState.activeHeader)
                    views.setTextViewText(R.id.widget_celestial_next_name, dynamicState.activeName)
                    views.setTextViewText(R.id.widget_celestial_next_time, dynamicState.activeTime)
                    views.setTextViewText(R.id.widget_celestial_countdown, dynamicState.countdownText)

                    val progressPercent = json.optInt("progressPercent", 60).coerceIn(0, 100)
                    views.setProgressBar(R.id.widget_celestial_progress_bar, 100, progressPercent, false)

                    // 6. Horaires des 5 Prières canoniques & Chourouq dans la grille du bas
                    val times = json.optJSONObject("times")
                    val fajrTime = times?.optString("fajr", "05:49") ?: "05:49"
                    val sunriseTime = times?.optString("sunrise", "07:05") ?: "07:05"
                    val dhuhrTime = times?.optString("dhuhr", "13:12") ?: "13:12"
                    val asrTime = times?.optString("asr", "16:32") ?: "16:32"
                    val maghribTime = times?.optString("maghrib", "19:15") ?: "19:15"
                    val ishaTime = times?.optString("isha", "20:28") ?: "20:28"

                    views.setTextViewText(R.id.time_celestial_fajr, fajrTime)
                    views.setTextViewText(R.id.time_celestial_sunrise, sunriseTime)
                    views.setTextViewText(R.id.time_celestial_dhuhr, dhuhrTime)
                    views.setTextViewText(R.id.time_celestial_asr, asrTime)
                    views.setTextViewText(R.id.time_celestial_maghrib, maghribTime)
                    views.setTextViewText(R.id.time_celestial_isha, ishaTime)

                    // Mise en avant de la prière active
                    highlightActivePrayerCell(views, dynamicState.activeKey)

                    // Programmer la prochaine alarme (au changement de prière ou 15 min max)
                    PrayerWidgetUpdater.scheduleNextAlarm(context, dynamicState.millisUntilNext)

                } catch (e: Exception) {
                    e.printStackTrace()
                }
            } else {
                // Rendu initial par défaut hors données locales
                val bannerBitmap = BannerWidgetRenderer.renderBannerBitmap(
                    context = context,
                    targetWidth = 800,
                    targetHeight = 360,
                    sunAlt = 25f,
                    isNight = false
                )
                views.setImageViewBitmap(R.id.widget_celestial_banner, bannerBitmap)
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

        private fun applyCardTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int) {
            val cardRes = if (isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light
            views.setImageViewResource(R.id.widget_celestial_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_celestial_card, "setImageAlpha", alpha255)

            val pillRes = if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_gold_light
            views.setInt(R.id.widget_celestial_location_pill, "setBackgroundResource", pillRes)
            views.setInt(R.id.widget_celestial_dates_pill, "setBackgroundResource", pillRes)

            val primaryTextColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val subMutedColor = if (isDark) Color.parseColor("#8E887E") else Color.parseColor("#6B6660")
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

        private fun highlightActivePrayerCell(views: RemoteViews, activeKey: String) {
            // Réinitialiser les cellules par défaut
            val defaultCellBg = R.drawable.widget_badge_anthracite_dark
            views.setInt(R.id.cell_celestial_fajr, "setBackgroundResource", defaultCellBg)
            views.setInt(R.id.cell_celestial_sunrise, "setBackgroundResource", defaultCellBg)
            views.setInt(R.id.cell_celestial_dhuhr, "setBackgroundResource", defaultCellBg)
            views.setInt(R.id.cell_celestial_asr, "setBackgroundResource", defaultCellBg)
            views.setInt(R.id.cell_celestial_maghrib, "setBackgroundResource", defaultCellBg)
            views.setInt(R.id.cell_celestial_isha, "setBackgroundResource", defaultCellBg)

            val activeBg = R.drawable.widget_row_highlight_dark

            when (activeKey.lowercase()) {
                "fajr" -> views.setInt(R.id.cell_celestial_fajr, "setBackgroundResource", activeBg)
                "sunrise", "chourouq" -> views.setInt(R.id.cell_celestial_sunrise, "setBackgroundResource", activeBg)
                "dhuhr", "dhouhr" -> views.setInt(R.id.cell_celestial_dhuhr, "setBackgroundResource", activeBg)
                "asr" -> views.setInt(R.id.cell_celestial_asr, "setBackgroundResource", activeBg)
                "maghrib" -> views.setInt(R.id.cell_celestial_maghrib, "setBackgroundResource", activeBg)
                "isha", "icha" -> views.setInt(R.id.cell_celestial_isha, "setBackgroundResource", activeBg)
            }
        }
    }
}
