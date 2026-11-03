package com.walasr.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Paint
import android.widget.RemoteViews
import com.walasr.app.MainActivity
import com.walasr.app.R
import org.json.JSONObject
import java.util.Calendar

open class PrayerWidgetHijriSquareProvider : AppWidgetProvider() {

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
            Intent.ACTION_TIME_CHANGED,
            PrayerWidgetProvider.ACTION_REFRESH -> {
                PrayerWidgetSyncManager.refreshAllWidgets(context)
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
        fun requestUpdate(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val cn = ComponentName(context, PrayerWidgetHijriSquareProvider::class.java)
            val ids = mgr.getAppWidgetIds(cn)
            if (ids.isNotEmpty()) {
                val views = buildViews(context)
                for (id in ids) {
                    mgr.updateAppWidget(id, views)
                }
            }
        }

        fun buildViews(context: Context): RemoteViews {
            val views = RemoteViews(context.packageName, R.layout.prayer_widget_hijri_square)
            val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            val rawJson = prefs.getString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, null)
            if (PrayerWidgetAvailability.isUnavailable(rawJson)) {
                return PrayerWidgetAvailability.buildViews(context, rawJson)
            }

            // Click opens the app
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingLaunch = PendingIntent.getActivity(
                context,
                0,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_hijri_square_shell, pendingLaunch)

            var themePref = "auto"
            var opacityVal = 100

            var isBordeaux = false
            var isCafe = false
            var isDark = true

            var language = "fr"
            var hijriDay = "27"
            var hijriMonthYear = "Rabia ath-Thani 1448"
            var hijriDayNameFromPayload: String? = null
            var lunarHeaderFromPayload: String? = null

            if (!rawJson.isNullOrEmpty()) {
                try {
                    val json = JSONObject(rawJson)

                    val widgetSettings = json.optJSONObject("widgetSettings")
                    val config = widgetSettings?.optJSONObject("prayerWidgetHijriSquare")
                        ?: widgetSettings?.optJSONObject("prayerWidgetHijri")
                    if (config != null) {
                        themePref = config.optString("theme", "auto")
                        opacityVal = config.optInt("opacity", 100)
                    }

                    val goldTheme = json.optString("goldTheme", "gold_24k")
                    isBordeaux = goldTheme == "bordeaux"
                    isCafe = goldTheme == "cafe"
                    isDark = PrayerWidgetProvider.resolveIsDark(context, themePref, json)

                    language = json.optString("language", "fr").lowercase()
                    hijriDay = json.optString("hijriDay", "27")
                    hijriMonthYear = json.optString("hijriMonthYear", "Rabia ath-Thani 1448")
                    if (json.has("hijriDayName")) {
                        hijriDayNameFromPayload = json.optString("hijriDayName")
                    }
                    if (json.has("lunarHijriHeader")) {
                        lunarHeaderFromPayload = json.optString("lunarHijriHeader")
                    }
                } catch (e: Exception) {
                    e.printStackTrace()
                }
            } else {
                isDark = PrayerWidgetProvider.resolveIsDark(context, themePref)
            }

            // Theme card
            val cardRes = if (isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light
            views.setImageViewResource(R.id.widget_hijri_square_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_hijri_square_card, "setImageAlpha", alpha255)
            views.setImageViewResource(R.id.widget_greg_square_card, cardRes)
            views.setInt(R.id.widget_greg_square_card, "setImageAlpha", alpha255)

            // Day of week resolution
            val cal = Calendar.getInstance()
            val dayOfWeek = cal.get(Calendar.DAY_OF_WEEK)
            val defaultDayName = when (dayOfWeek) {
                Calendar.SUNDAY -> if (language == "ar") "الأحد" else "Al-Ahad"
                Calendar.MONDAY -> if (language == "ar") "الإثنين" else "Al-Ithnayn"
                Calendar.TUESDAY -> if (language == "ar") "الثلاثاء" else "Ath-Thoulatha"
                Calendar.WEDNESDAY -> if (language == "ar") "الأربعاء" else "Al-Arba'a"
                Calendar.THURSDAY -> if (language == "ar") "الخميس" else "Al-Khamis"
                Calendar.FRIDAY -> if (language == "ar") "الجمعة" else "Al-Joumou'a"
                Calendar.SATURDAY -> if (language == "ar") "السبت" else "As-Sabt"
                else -> "Al-Khamis"
            }
            val displayDayName = hijriDayNameFromPayload?.takeIf { it.isNotEmpty() } ?: defaultDayName

            val defaultHeader = if (language == "ar") "قمري / هجري" else if (language == "en") "LUNAR / HIJRI" else "LUNAIRE / HÉGIRIEN"
            val displayHeader = lunarHeaderFromPayload?.takeIf { it.isNotEmpty() } ?: defaultHeader

            // Official Colors matching CalendarCard.tsx
            val goldColor = Color.parseColor("#CFAE68")
            val primaryTextColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val secondaryTextColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")

            // Moon icon tint
            views.setInt(R.id.hijri_widget_square_moon_icon, "setColorFilter", goldColor)

            // 1. Header: ☾ LUNAIRE / HÉGIRIEN
            views.setImageViewBitmap(
                R.id.hijri_widget_square_badge,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    displayHeader,
                    9.5f,
                    goldColor,
                    WidgetTypographyRenderer.getOutfitBold(context),
                    letterSpacing = 0.05f,
                    align = Paint.Align.CENTER
                )
            )

            // 2. Big Day Number: 27 in GOLD
            views.setImageViewBitmap(
                R.id.hijri_widget_square_day,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    hijriDay,
                    36f,
                    goldColor,
                    WidgetTypographyRenderer.getOutfitBold(context),
                    letterSpacing = -0.02f,
                    align = Paint.Align.CENTER
                )
            )

            // 3. Day Name: Al-Khamis in Outfit Bold
            views.setImageViewBitmap(
                R.id.hijri_widget_square_day_name,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    displayDayName,
                    13f,
                    primaryTextColor,
                    WidgetTypographyRenderer.getOutfitBold(context),
                    align = Paint.Align.CENTER
                )
            )

            // 4. Month & Year: Rabia ath-Thani 1448 in Outfit Medium
            views.setImageViewBitmap(
                R.id.hijri_widget_square_month_year,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    hijriMonthYear,
                    11.5f,
                    secondaryTextColor,
                    WidgetTypographyRenderer.getOutfitMedium(context),
                    align = Paint.Align.CENTER
                )
            )

            // Gregorian card (SOLAIRE / GRÉGORIEN), same layout as the Hijri card
            val locale = java.util.Locale(language)
            fun capitalized(pattern: String): String =
                java.text.SimpleDateFormat(pattern, locale).format(cal.time)
                    .replaceFirstChar { it.titlecase(locale) }
            val gregHeader = if (language == "ar") "شمسي / ميلادي" else if (language == "en") "SOLAR / GREGORIAN" else "SOLAIRE / GRÉGORIEN"
            val gregDay = java.text.SimpleDateFormat("d", locale).format(cal.time)
            val gregDayName = capitalized("EEEE")
            val gregMonthYear = capitalized("LLLL yyyy")
            val gregHeaderColor = if (isDark) Color.parseColor("#9CA3AF") else Color.parseColor("#64748B")

            views.setInt(R.id.greg_widget_square_sun_icon, "setColorFilter", gregHeaderColor)
            views.setImageViewBitmap(
                R.id.greg_widget_square_badge,
                WidgetTypographyRenderer.createTextBitmap(
                    context, gregHeader, 9.5f, gregHeaderColor,
                    WidgetTypographyRenderer.getOutfitBold(context),
                    letterSpacing = 0.05f, align = Paint.Align.CENTER
                )
            )
            views.setImageViewBitmap(
                R.id.greg_widget_square_day,
                WidgetTypographyRenderer.createTextBitmap(
                    context, gregDay, 36f, primaryTextColor,
                    WidgetTypographyRenderer.getOutfitBold(context),
                    letterSpacing = -0.02f, align = Paint.Align.CENTER
                )
            )
            views.setImageViewBitmap(
                R.id.greg_widget_square_day_name,
                WidgetTypographyRenderer.createTextBitmap(
                    context, gregDayName, 13f, primaryTextColor,
                    WidgetTypographyRenderer.getOutfitBold(context),
                    align = Paint.Align.CENTER
                )
            )
            views.setImageViewBitmap(
                R.id.greg_widget_square_month_year,
                WidgetTypographyRenderer.createTextBitmap(
                    context, gregMonthYear, 11.5f, secondaryTextColor,
                    WidgetTypographyRenderer.getOutfitMedium(context),
                    align = Paint.Align.CENTER
                )
            )

            return views
        }
    }
}
