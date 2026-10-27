package com.walasr.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.widget.RemoteViews
import com.walasr.app.MainActivity
import com.walasr.app.R
import org.json.JSONObject
import java.util.Calendar

open class PrayerWidgetHijriProvider : AppWidgetProvider() {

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
            val cn = ComponentName(context, PrayerWidgetHijriProvider::class.java)
            val ids = mgr.getAppWidgetIds(cn)
            if (ids.isNotEmpty()) {
                val views = buildViews(context)
                for (id in ids) {
                    mgr.updateAppWidget(id, views)
                }
            }
        }

        fun buildViews(context: Context): RemoteViews {
            val views = RemoteViews(context.packageName, R.layout.prayer_widget_hijri)
            val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            val rawJson = prefs.getString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, null)
            if (PrayerWidgetAvailability.isUnavailable(rawJson)) {
                return PrayerWidgetAvailability.buildViews(context, rawJson)
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingLaunch = PendingIntent.getActivity(
                context,
                0,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_hijri_shell, pendingLaunch)

            var themePref = "auto"
            var opacityVal = 100

            if (rawJson.isNullOrEmpty()) {
                val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref)
                val (brandEmerald, countdownTextColor) = applyTheme(views, isDark, opacityVal)
                val lottieBmp = LottieWidgetHelper.renderLottieBitmap(context, if (isDark) "sunset-dark" else "sunset", 180, 0.5f)
                if (lottieBmp != null) {
                    views.setImageViewBitmap(R.id.widget_next_icon, lottieBmp)
                } else {
                    views.setImageViewResource(R.id.widget_next_icon, R.drawable.ic_prayer_maghrib)
                }
                views.setImageViewBitmap(
                    R.id.widget_next_name_fr,
                    WidgetTypographyRenderer.createTextBitmap(context, "Maghrib", 16.5f, brandEmerald, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_next_name_ar,
                    WidgetTypographyRenderer.createTextBitmap(context, "المغرب", 13.5f, brandEmerald, WidgetTypographyRenderer.getKfgqpc(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_next_countdown,
                    WidgetTypographyRenderer.createTextBitmap(context, "dans 23 min", 11f, countdownTextColor, WidgetTypographyRenderer.getOutfitBold(context))
                )
                views.setImageViewBitmap(
                    R.id.widget_next_time,
                    WidgetTypographyRenderer.createTextBitmap(context, "18:54", 19f, brandEmerald, WidgetTypographyRenderer.getOutfitBold(context))
                )
                return views
            }

            try {
                val json = JSONObject(rawJson)

                val widgetSettings = json.optJSONObject("widgetSettings")
                val config = widgetSettings?.optJSONObject("prayerWidgetHijri")
                if (config != null) {
                    themePref = config.optString("theme", "auto")
                    opacityVal = config.optInt("opacity", 100)
                }

                val goldTheme = json.optString("goldTheme", "gold_24k")
                val isBordeaux = goldTheme == "bordeaux"
                val isCafe = goldTheme == "cafe"
                val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref, json)
                val (brandEmerald, countdownTextColor) = applyTheme(views, isDark, opacityVal, isBordeaux, isCafe)

                val language = json.optString("language", "fr").lowercase()
                val isAr = (language == "ar")

                // Dynamically compute current next prayer & countdown based on real time
                val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)
                val activeName = dynamicState.activeName
                val activeKey = dynamicState.activeKey
                val countdownText = WidgetTypographyRenderer.formatDigitsForLang(dynamicState.countdownText, language)
                val activeTime = WidgetTypographyRenderer.formatTimeForLang(dynamicState.activeTime.ifEmpty { "18:54" }, language)

                val isFriday = json.optBoolean("isFriday", false) || Calendar.getInstance().get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY
                // Arabic name resolution
                val activeNameAr = if (dynamicState.activeNameAr.isNotEmpty()) {
                    dynamicState.activeNameAr
                } else {
                    when (activeKey.lowercase()) {
                        "fajr" -> "الفجر"
                        "sunrise", "chourouq" -> "الشروق"
                        "dhuhr", "joumoua", "jumuah" -> if (isFriday) "الجمعة" else "الظهر"
                        "asr" -> "العصر"
                        "maghrib" -> "المغرب"
                        "isha" -> "العشاء"
                        "middleofthenight", "midnight" -> "منتصف الليل"
                        "lastthirdofthenight", "tahajjud" -> "الثلث الأخير"
                        else -> "المغرب"
                    }
                }

                // 1. Lottie icon rendering (Agrandie & expressive)
                val lottieName = LottieWidgetHelper.resolvePrayerLottieName(activeKey, isDark)
                val lottieBmp = LottieWidgetHelper.renderLottieBitmap(context, lottieName, 180, 0.5f)
                if (lottieBmp != null) {
                    views.setImageViewBitmap(R.id.widget_next_icon, lottieBmp)
                } else {
                    val iconRes = when (activeKey.lowercase()) {
                        "fajr" -> R.drawable.ic_prayer_fajr
                        "sunrise", "chourouq" -> R.drawable.ic_prayer_sunrise
                        "dhuhr" -> R.drawable.ic_prayer_dhuhr
                        "asr" -> R.drawable.ic_prayer_asr
                        "maghrib" -> R.drawable.ic_prayer_maghrib
                        "isha" -> R.drawable.ic_prayer_isha
                        else -> R.drawable.ic_prayer_maghrib
                    }
                    views.setImageViewResource(R.id.widget_next_icon, iconRes)
                }

                // 2. Nom de la prière en Outfit Bold officiel Wal-Asr (taille adaptative anti-débordement)
                val isLongName = activeName.length > 9 || activeName.contains(" ")
                val nameFrSize = if (isLongName) 12.5f else 15f
                val nameArSize = if (isLongName) 10.5f else 12f
                val countdownSize = if (isLongName) 8.5f else 9f
                val timeSize = if (isLongName) 15.5f else 17.5f

                views.setImageViewBitmap(
                    R.id.widget_next_name_fr,
                    WidgetTypographyRenderer.createTextBitmap(
                        context,
                        activeName,
                        nameFrSize,
                        brandEmerald,
                        WidgetTypographyRenderer.getOutfitBold(context)
                    )
                )

                // 3. Nom arabe sacré en KFGQPCHafs
                if (isAr) {
                    views.setViewVisibility(R.id.widget_next_name_ar, android.view.View.GONE)
                } else {
                    views.setViewVisibility(R.id.widget_next_name_ar, android.view.View.VISIBLE)
                    views.setImageViewBitmap(
                        R.id.widget_next_name_ar,
                        WidgetTypographyRenderer.createTextBitmap(
                            context,
                            activeNameAr,
                            nameArSize,
                            brandEmerald,
                            WidgetTypographyRenderer.getKfgqpc(context)
                        )
                    )
                }

                // 4. Compte à rebours en Outfit Bold
                views.setImageViewBitmap(
                    R.id.widget_next_countdown,
                    WidgetTypographyRenderer.createTextBitmap(
                        context,
                        countdownText,
                        countdownSize,
                        countdownTextColor,
                        WidgetTypographyRenderer.getOutfitBold(context)
                    )
                )

                // 5. Heure canonique en Outfit Bold
                views.setImageViewBitmap(
                    R.id.widget_next_time,
                    WidgetTypographyRenderer.createTextBitmap(
                        context,
                        activeTime,
                        timeSize,
                        brandEmerald,
                        WidgetTypographyRenderer.getOutfitBold(context)
                    )
                )

                // Schedule alarm so widgets keep counting down dynamically
                PrayerWidgetUpdater.scheduleNextAlarm(context, dynamicState.millisUntilNext)

            } catch (e: Exception) {
                e.printStackTrace()
            }

            return views
        }

        private fun applyTheme(
            views: RemoteViews,
            isDark: Boolean,
            opacityVal: Int,
            isBordeaux: Boolean = false,
            isCafe: Boolean = false
        ): Pair<Int, Int> {
            // Card background & opacity
            val cardRes = if (isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light
            views.setImageViewResource(R.id.widget_hijri_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_hijri_card, "setImageAlpha", alpha255)

            // Countdown Pill (GoldBorderCard)
            val pillRes = if (isCafe) {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_cafe_light
            } else if (isBordeaux) {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_bordeaux_light
            } else {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_gold_light
            }
            views.setInt(R.id.widget_next_pill, "setBackgroundResource", pillRes)

            // Brand Colors
            val brandEmerald = if (isDark) {
                Color.parseColor("#46A081")
            } else if (isCafe) {
                Color.parseColor("#6F4E37")
            } else if (isBordeaux) {
                Color.parseColor("#7F1734")
            } else {
                Color.parseColor("#00798E")
            }

            val countdownTextColor = Color.parseColor("#F2E7D2")
            views.setInt(R.id.widget_next_clock_icon, "setColorFilter", countdownTextColor)

            return Pair(brandEmerald, countdownTextColor)
        }
    }
}
