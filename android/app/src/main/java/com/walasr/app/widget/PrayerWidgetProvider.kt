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
import android.util.Log
import android.widget.RemoteViews
import android.view.View
import com.walasr.app.MainActivity
import com.walasr.app.R
import org.json.JSONObject
import java.util.Calendar

open class PrayerWidgetProvider : AppWidgetProvider() {

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        PrayerWidgetSyncManager.register(context)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        PrayerWidgetSyncManager.register(context)
        when (intent.action) {
            Intent.ACTION_USER_PRESENT,
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_TIMEZONE_CHANGED,
            Intent.ACTION_TIME_CHANGED -> {
                PrayerWidgetSyncManager.refreshAllWidgets(context)
            }
            ACTION_REFRESH -> {
                val pendingResult = goAsync()
                try {
                    PrayerWidgetSyncManager.handleSystemRefresh(context, intent.action) {
                        pendingResult.finish()
                    }
                } catch (e: Exception) {
                    pendingResult.finish()
                    Log.e("PrayerWidgetProvider", "Scheduled widget refresh failed", e)
                }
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
            if (PrayerWidgetAvailability.isUnavailable(rawJson)) {
                return PrayerWidgetAvailability.buildViews(context, rawJson)
            }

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
            views.setOnClickPendingIntent(R.id.widget_location, pendingRefresh)
            views.setOnClickPendingIntent(R.id.widget_location_pill, pendingRefresh)

            var themePref = "auto"
            var opacityVal = 100

            if (rawJson.isNullOrEmpty()) {
                val isDark = resolveIsDark(context, themePref)
                applyTheme(views, isDark, opacityVal)
                val pillTextColor = Color.parseColor("#F2E7D2")
                views.setImageViewBitmap(
                    R.id.widget_location,
                    WidgetTypographyRenderer.createTextBitmap(context, "Wal-Asr", 11f, pillTextColor, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_hijri,
                    WidgetTypographyRenderer.createTextBitmap(context, "", 10.5f, pillTextColor, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_next_label,
                    WidgetTypographyRenderer.createTextBitmap(context, "PROCHAINE PRIÈRE", 9.5f, pillTextColor, WidgetTypographyRenderer.getOutfitBold(context), letterSpacing = 0.05f)
                )
                views.setImageViewBitmap(
                    R.id.widget_next_dot,
                    WidgetTypographyRenderer.createTextBitmap(context, " · ", 9.5f, pillTextColor, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_next_name,
                    WidgetTypographyRenderer.createTextBitmap(context, "Wal-Asr", 12f, pillTextColor, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_next_countdown,
                    WidgetTypographyRenderer.createTextBitmap(context, "Ouvrir l'application", 12f, pillTextColor, WidgetTypographyRenderer.getOutfitMedium(context))
                )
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

                val goldTheme = json.optString("goldTheme", "gold_24k")
                val isBordeaux = goldTheme == "bordeaux"
                val isCafe = goldTheme == "cafe"
                val isDark = resolveIsDark(context, themePref, json)
                applyTheme(views, isDark, opacityVal, isBordeaux, isCafe, context)

                val language = json.optString("language", "fr")
                val rawCityName = json.optString("cityName", "Wal-Asr")
                val cityName = WidgetTypographyRenderer.localizeCity(rawCityName, language)
                val rawWidgetDates = json.optString("widgetDates", json.optString("hijriDate", ""))
                val widgetDates = WidgetTypographyRenderer.formatDigitsForLang(rawWidgetDates, language)

                // Dynamically compute current next prayer & countdown based on real time
                val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)
                val nextName = dynamicState.activeName
                val nextKey = dynamicState.activeKey
                val nextCountdown = WidgetTypographyRenderer.formatDigitsForLang(dynamicState.countdownText, language)

                val pillTextColor = Color.parseColor("#F2E7D2")
                val heroLabelColor = if (isDark) Color.parseColor("#62B89A") else if (isCafe) Color.parseColor("#6F4E37") else if (isBordeaux) Color.parseColor("#7F1734") else Color.parseColor("#00798E")
                val heroNameColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
                val heroCountdownColor = if (isDark) Color.parseColor("#F2E7D2") else if (isCafe) Color.parseColor("#6F4E37") else if (isBordeaux) Color.parseColor("#7F1734") else Color.parseColor("#00798E")

                views.setImageViewBitmap(
                    R.id.widget_location,
                    WidgetTypographyRenderer.createTextBitmap(context, cityName, 10.5f, pillTextColor, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_hijri,
                    WidgetTypographyRenderer.createTextBitmap(context, widgetDates, 9.5f, pillTextColor, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setTextColor(R.id.widget_refresh_btn, pillTextColor)
                if (dynamicState.activeHeader.isEmpty()) {
                    views.setViewVisibility(R.id.widget_next_label, View.GONE)
                    views.setViewVisibility(R.id.widget_next_dot, View.GONE)
                } else {
                    views.setViewVisibility(R.id.widget_next_label, View.VISIBLE)
                    views.setViewVisibility(R.id.widget_next_dot, View.VISIBLE)
                    views.setImageViewBitmap(
                        R.id.widget_next_label,
                        WidgetTypographyRenderer.createTextBitmap(context, dynamicState.activeHeader, 9.5f, heroLabelColor, WidgetTypographyRenderer.getOutfitBold(context), letterSpacing = 0.05f)
                    )
                    views.setImageViewBitmap(
                        R.id.widget_next_dot,
                        WidgetTypographyRenderer.createTextBitmap(context, " · ", 9.5f, heroLabelColor, WidgetTypographyRenderer.getOutfitBold(context))
                    )
                }
                views.setImageViewBitmap(
                    R.id.widget_next_name,
                    WidgetTypographyRenderer.createTextBitmap(context, nextName, 12f, heroNameColor, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_next_countdown,
                    WidgetTypographyRenderer.createTextBitmap(context, nextCountdown, 12f, heroCountdownColor, WidgetTypographyRenderer.getOutfitMedium(context))
                )

                // Schedule next alarm so widgets stay in sync
                PrayerWidgetUpdater.scheduleNextAlarm(context, dynamicState.millisUntilNext)

                // Times & Labels
                val times = json.optJSONObject("times")
                val labels = json.optJSONObject("prayerLabels")

                // Highlight active cell vs inactive cells with exact palette
                val cells = mapOf(
                    "fajr" to Triple(R.id.cell_fajr, R.id.name_fajr, R.id.time_fajr),
                    "sunrise" to Triple(R.id.cell_sunrise, R.id.name_sunrise, R.id.time_sunrise),
                    "dhuhr" to Triple(R.id.cell_dhuhr, R.id.name_dhuhr, R.id.time_dhuhr),
                    "asr" to Triple(R.id.cell_asr, R.id.name_asr, R.id.time_asr),
                    "maghrib" to Triple(R.id.cell_maghrib, R.id.name_maghrib, R.id.time_maghrib),
                    "isha" to Triple(R.id.cell_isha, R.id.name_isha, R.id.time_isha)
                )

                val isFriday = json.optBoolean("isFriday", false) || Calendar.getInstance().get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY
                val dhuhrLabel = if (isFriday) {
                    if (language == "ar") "الجمعة" else if (language == "en") "Jumu'ah" else "Joumou'a"
                } else {
                    if (language == "ar") "الظهر" else if (language == "en") "Dhuhr" else "Dhouhr"
                }

                val defaultLabels = mapOf(
                    "fajr" to (if (language == "ar") "الفجر" else "Fajr"),
                    "sunrise" to (if (language == "ar") "الشروق" else if (language == "en") "Sunrise" else "Chourouq"),
                    "dhuhr" to dhuhrLabel,
                    "asr" to (if (language == "ar") "العصر" else "Asr"),
                    "maghrib" to (if (language == "ar") "المغرب" else "Maghrib"),
                    "isha" to (if (language == "ar") "العشاء" else if (language == "en") "Isha" else "Icha")
                )

                val inactiveBg = if (isDark) {
                    getDrawableRes(context, "widget_badge_anthracite_dark", R.drawable.widget_badge_anthracite_dark)
                } else {
                    getDrawableRes(context, "widget_badge_anthracite_light", R.drawable.widget_badge_anthracite_light)
                }
                val activeBg = if (isDark) {
                    getDrawableRes(context, "widget_row_highlight_dark", R.drawable.widget_row_highlight_dark)
                } else if (isCafe) {
                    getDrawableRes(context, "widget_row_highlight_cafe_light", R.drawable.widget_row_highlight_cafe_light)
                } else if (isBordeaux) {
                    getDrawableRes(context, "widget_row_highlight_bordeaux_light", R.drawable.widget_row_highlight_bordeaux_light)
                } else {
                    getDrawableRes(context, "widget_row_highlight_light", R.drawable.widget_row_highlight_light)
                }
                val inactiveNameColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
                val inactiveTimeColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")

                val normalizedKey = when (nextKey.lowercase()) {
                    "chourouq" -> "sunrise"
                    "dhouhr", "joumoua", "jumuah" -> "dhuhr"
                    "icha" -> "isha"
                    else -> nextKey.lowercase()
                }

                for ((key, triple) in cells) {
                    val (cellId, nameId, timeId) = triple
                    val isActive = (key == normalizedKey)
                    views.setInt(cellId, "setBackgroundResource", if (isActive) activeBg else inactiveBg)

                    val nStr = if (key == "dhuhr" && isFriday) dhuhrLabel else (labels?.optString(key, defaultLabels[key] ?: key) ?: (defaultLabels[key] ?: key))
                    val rawTStr = times?.optString(key, "--:--") ?: "--:--"
                    val tStr = WidgetTypographyRenderer.formatTimeForLang(rawTStr, language)

                    val nColor = if (isActive) Color.WHITE else inactiveNameColor
                    val tColor = if (isActive) Color.WHITE else inactiveTimeColor

                    val nFont = if (isActive) WidgetTypographyRenderer.getOutfitBold(context) else WidgetTypographyRenderer.getOutfitMedium(context)
                    val tFont = if (isActive) WidgetTypographyRenderer.getOutfitBlack(context) else WidgetTypographyRenderer.getOutfitBold(context)

                    views.setImageViewBitmap(
                        nameId,
                        WidgetTypographyRenderer.createTextBitmap(context, nStr, 9.5f, nColor, nFont, align = Paint.Align.CENTER)
                    )
                    views.setImageViewBitmap(
                        timeId,
                        WidgetTypographyRenderer.createTextBitmap(context, tStr, 11f, tColor, tFont, align = Paint.Align.CENTER)
                    )
                }

            } catch (e: Exception) {
                e.printStackTrace()
            }

            return views
        }

        private fun applyTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int, isBordeaux: Boolean = false, isCafe: Boolean = false, context: Context? = null) {
            // Card background & opacity
            val cardRes = if (isDark) {
                if (context != null) getDrawableRes(context, "widget_card_dark", R.drawable.widget_card_dark) else R.drawable.widget_card_dark
            } else {
                if (context != null) getDrawableRes(context, "widget_card_light", R.drawable.widget_card_light) else R.drawable.widget_card_light
            }
            views.setImageViewResource(R.id.widget_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_card, "setImageAlpha", alpha255)

            // Header Pills (widget_location_pill & widget_dates_pill)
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
            views.setInt(R.id.widget_location_pill, "setBackgroundResource", pillRes)
            views.setInt(R.id.widget_dates_pill, "setBackgroundResource", pillRes)

            val pillTextColor = Color.parseColor("#F2E7D2")
            views.setTextColor(R.id.widget_refresh_btn, pillTextColor)

            // Next Prayer Hero Strip background & texts
            val heroBgRes = if (isDark) {
                if (context != null) getDrawableRes(context, "widget_badge_emerald_dark", R.drawable.widget_badge_emerald_dark) else R.drawable.widget_badge_emerald_dark
            } else if (isCafe) {
                if (context != null) getDrawableRes(context, "widget_badge_cafe_light", R.drawable.widget_badge_cafe_light) else R.drawable.widget_badge_cafe_light
            } else if (isBordeaux) {
                if (context != null) getDrawableRes(context, "widget_badge_bordeaux_light", R.drawable.widget_badge_bordeaux_light) else R.drawable.widget_badge_bordeaux_light
            } else {
                if (context != null) getDrawableRes(context, "widget_badge_emerald_light", R.drawable.widget_badge_emerald_light) else R.drawable.widget_badge_emerald_light
            }
            views.setInt(R.id.widget_next_strip, "setBackgroundResource", heroBgRes)
        }
    }
}
