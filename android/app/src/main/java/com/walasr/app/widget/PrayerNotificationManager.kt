package com.walasr.app.widget

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.BitmapFactory
import android.os.Build
import android.widget.RemoteViews
import android.view.View
import androidx.core.app.NotificationCompat
import com.walasr.app.MainActivity
import com.walasr.app.R
import org.json.JSONObject
import java.util.Calendar

object PrayerNotificationManager {

    const val CHANNEL_ID = "wal_asr_ongoing_prayer"
    const val NOTIFICATION_ID = 1001

    private fun getDrawableRes(context: Context, name: String, fallback: Int): Int {
        val id = context.resources.getIdentifier(name, "drawable", context.packageName)
        return if (id != 0) id else fallback
    }

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val existing = mgr.getNotificationChannel(CHANNEL_ID)
            if (existing == null) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "Wal-Asr · Notification permanente",
                    NotificationManager.IMPORTANCE_LOW
                ).apply {
                    description = "Affichage permanent des horaires de prière et du compte à rebours"
                    setShowBadge(false)
                    enableVibration(false)
                    enableLights(false)
                }
                mgr.createNotificationChannel(channel)
            }
        }
    }

    fun updateOngoingNotification(context: Context) {
        val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
        val rawJson = prefs.getString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, null) ?: return
        try {
            val json = JSONObject(rawJson)
            updateOngoingNotification(context, json)
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    fun updateOngoingNotification(context: Context, json: JSONObject) {
        if (json.optBoolean(PrayerWidgetAvailability.KEY_TIME_ZONE_UNAVAILABLE, false)) {
            cancelOngoingNotification(context)
            return
        }
        ensureChannel(context)

        val language = json.optString("language", "fr")
        val rawCityName = json.optString("cityName", "Wal-Asr")
        val cityName = WidgetTypographyRenderer.localizeCity(rawCityName, language)
        val rawHijriDate = json.optString("hijriDate", "")
        val hijriDate = WidgetTypographyRenderer.formatDigitsForLang(rawHijriDate, language)
        val rawGregorianDate = json.optString("gregorianDate", "")
        val gregorianDate = WidgetTypographyRenderer.formatDigitsForLang(rawGregorianDate, language)
        val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)
        val nextKey = dynamicState.activeKey
        val nextName = dynamicState.activeName
        val nextCountdown = WidgetTypographyRenderer.formatDigitsForLang(dynamicState.countdownText, language)
        val nextTime = WidgetTypographyRenderer.formatTimeForLang(dynamicState.activeTime, language)

        val times = json.optJSONObject("times")
        val fajr = WidgetTypographyRenderer.formatTimeForLang(times?.optString("fajr", "--:--") ?: "--:--", language)
        val sunrise = WidgetTypographyRenderer.formatTimeForLang(times?.optString("sunrise", "--:--") ?: "--:--", language)
        val dhuhr = WidgetTypographyRenderer.formatTimeForLang(times?.optString("dhuhr", "--:--") ?: "--:--", language)
        val asr = WidgetTypographyRenderer.formatTimeForLang(times?.optString("asr", "--:--") ?: "--:--", language)
        val maghrib = WidgetTypographyRenderer.formatTimeForLang(times?.optString("maghrib", "--:--") ?: "--:--", language)
        val isha = WidgetTypographyRenderer.formatTimeForLang(times?.optString("isha", "--:--") ?: "--:--", language)
        val isFriday = json.optBoolean("isFriday", false) || Calendar.getInstance().get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY
        val defaultDhuhr = if (isFriday) {
            if (language == "ar") "الجمعة" else if (language == "en") "Jumu'ah" else "Joumou'a"
        } else {
            if (language == "ar") "الظهر" else if (language == "en") "Dhuhr" else "Dhouhr"
        }

        val labels = json.optJSONObject("prayerLabels")
        val labelFajr = labels?.optString("fajr", "Fajr") ?: "Fajr"
        val labelSunrise = labels?.optString("sunrise", "Chourouq") ?: "Chourouq"
        val labelDhuhr = if (isFriday) defaultDhuhr else (labels?.optString("dhuhr", defaultDhuhr) ?: defaultDhuhr)
        val labelAsr = labels?.optString("asr", "Asr") ?: "Asr"
        val labelMaghrib = labels?.optString("maghrib", "Maghrib") ?: "Maghrib"
        val labelIsha = labels?.optString("isha", "Icha") ?: "Icha"

        val nextPrayerHeader = dynamicState.activeHeader

        val nightMask = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
        val isDark = if (json.has("isDark")) {
            json.optBoolean("isDark")
        } else {
            nightMask == Configuration.UI_MODE_NIGHT_YES
        }

        val goldTheme = json.optString("goldTheme", "gold_24k")
        val isBordeaux = goldTheme == "bordeaux"
        val isCafe = goldTheme == "cafe"

        val subColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
        val goldColor = Color.parseColor("#CFAE68") // WALASR_GOLD_PALETTE.radiant in BOTH modes
        val heroBgRes = if (isDark) {
            getDrawableRes(context, "widget_badge_emerald_dark", R.drawable.widget_badge_emerald_dark)
        } else if (isCafe) {
            getDrawableRes(context, "widget_badge_cafe_light", R.drawable.widget_badge_cafe_light)
        } else if (isBordeaux) {
            getDrawableRes(context, "widget_badge_bordeaux_light", R.drawable.widget_badge_bordeaux_light)
        } else {
            getDrawableRes(context, "widget_badge_emerald_light", R.drawable.widget_badge_emerald_light)
        }
        val heroLabelColor = if (isDark) Color.parseColor("#62B89A") else if (isCafe) Color.parseColor("#6F4E37") else if (isBordeaux) Color.parseColor("#7F1734") else Color.parseColor("#00798E")
        val heroNameColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
        val heroCountdownColor = if (isDark) Color.parseColor("#F2E7D2") else if (isCafe) Color.parseColor("#6F4E37") else if (isBordeaux) Color.parseColor("#7F1734") else Color.parseColor("#00798E")

        // 1. Collapsed RemoteViews: Next Prayer Hero Strip épuré (sans en-tête de date/ville)
        val collapsedViews = RemoteViews(context.packageName, R.layout.notification_prayer_collapsed)
        collapsedViews.setInt(R.id.notif_collapsed_next_strip, "setBackgroundResource", heroBgRes)
        if (nextPrayerHeader.isEmpty()) {
            collapsedViews.setViewVisibility(R.id.notif_collapsed_next_label, View.GONE)
            collapsedViews.setViewVisibility(R.id.notif_collapsed_dot, View.GONE)
        } else {
            collapsedViews.setViewVisibility(R.id.notif_collapsed_next_label, View.VISIBLE)
            collapsedViews.setViewVisibility(R.id.notif_collapsed_dot, View.VISIBLE)
            collapsedViews.setTextViewText(R.id.notif_collapsed_next_label, nextPrayerHeader)
            collapsedViews.setTextColor(R.id.notif_collapsed_next_label, heroLabelColor)
        }
        collapsedViews.setTextViewText(R.id.notif_collapsed_next_name, nextName)
        collapsedViews.setTextColor(R.id.notif_collapsed_next_name, heroNameColor)
        collapsedViews.setTextViewText(R.id.notif_collapsed_next_countdown, nextCountdown.ifEmpty { "À l'heure" })
        collapsedViews.setTextColor(R.id.notif_collapsed_next_countdown, heroCountdownColor)

        // 2. Expanded RemoteViews: City + Hijri Date + Next Prayer Hero Strip + 6 Prayer Cards
        val expandedViews = RemoteViews(context.packageName, R.layout.notification_prayer_expanded)
        expandedViews.setTextViewText(R.id.notif_exp_location, cityName)
        expandedViews.setTextColor(R.id.notif_exp_location, subColor)
        expandedViews.setTextViewText(R.id.notif_exp_hijri, hijriDate)
        expandedViews.setTextColor(R.id.notif_exp_hijri, goldColor)
        expandedViews.setInt(R.id.notif_exp_next_strip, "setBackgroundResource", heroBgRes)
        if (nextPrayerHeader.isEmpty()) {
            expandedViews.setViewVisibility(R.id.notif_exp_next_label, View.GONE)
            expandedViews.setViewVisibility(R.id.notif_exp_dot, View.GONE)
        } else {
            expandedViews.setViewVisibility(R.id.notif_exp_next_label, View.VISIBLE)
            expandedViews.setViewVisibility(R.id.notif_exp_dot, View.VISIBLE)
            expandedViews.setTextViewText(R.id.notif_exp_next_label, nextPrayerHeader)
            expandedViews.setTextColor(R.id.notif_exp_next_label, heroLabelColor)
        }
        expandedViews.setTextViewText(R.id.notif_exp_next_name, nextName)
        expandedViews.setTextColor(R.id.notif_exp_next_name, heroNameColor)
        expandedViews.setTextViewText(R.id.notif_exp_next_countdown, nextCountdown.ifEmpty { "À l'heure" })
        expandedViews.setTextColor(R.id.notif_exp_next_countdown, heroCountdownColor)

        // Prayer names and times
        expandedViews.setTextViewText(R.id.notif_name_fajr, labelFajr)
        expandedViews.setTextViewText(R.id.notif_time_fajr, fajr)
        expandedViews.setTextViewText(R.id.notif_name_sunrise, labelSunrise)
        expandedViews.setTextViewText(R.id.notif_time_sunrise, sunrise)
        expandedViews.setTextViewText(R.id.notif_name_dhuhr, labelDhuhr)
        expandedViews.setTextViewText(R.id.notif_time_dhuhr, dhuhr)
        expandedViews.setTextViewText(R.id.notif_name_asr, labelAsr)
        expandedViews.setTextViewText(R.id.notif_time_asr, asr)
        expandedViews.setTextViewText(R.id.notif_name_maghrib, labelMaghrib)
        expandedViews.setTextViewText(R.id.notif_time_maghrib, maghrib)
        expandedViews.setTextViewText(R.id.notif_name_isha, labelIsha)
        expandedViews.setTextViewText(R.id.notif_time_isha, isha)

        // Highlight active next prayer cell
        val cells = mapOf(
            "fajr" to Triple(R.id.notif_cell_fajr, R.id.notif_name_fajr, R.id.notif_time_fajr),
            "sunrise" to Triple(R.id.notif_cell_sunrise, R.id.notif_name_sunrise, R.id.notif_time_sunrise),
            "dhuhr" to Triple(R.id.notif_cell_dhuhr, R.id.notif_name_dhuhr, R.id.notif_time_dhuhr),
            "asr" to Triple(R.id.notif_cell_asr, R.id.notif_name_asr, R.id.notif_time_asr),
            "maghrib" to Triple(R.id.notif_cell_maghrib, R.id.notif_name_maghrib, R.id.notif_time_maghrib),
            "isha" to Triple(R.id.notif_cell_isha, R.id.notif_name_isha, R.id.notif_time_isha)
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

        for ((key, triple) in cells) {
            val (cellId, nameId, timeId) = triple
            if (key == nextKey) {
                expandedViews.setInt(cellId, "setBackgroundResource", activeBg)
                expandedViews.setTextColor(nameId, Color.WHITE)
                expandedViews.setTextColor(timeId, Color.WHITE)
            } else {
                expandedViews.setInt(cellId, "setBackgroundResource", inactiveBg)
                expandedViews.setTextColor(nameId, inactiveNameColor)
                expandedViews.setTextColor(timeId, inactiveTimeColor)
            }
        }

        // Launch pending intent
        val launchIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingLaunch = PendingIntent.getActivity(
            context,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val formattedGregorian = if (gregorianDate.isNotEmpty()) {
            gregorianDate.replaceFirstChar { if (it.isLowerCase()) it.titlecase() else it.toString() }
        } else {
            hijriDate
        }

        val largeIcon = try {
            BitmapFactory.decodeResource(context.resources, R.mipmap.ic_launcher)
        } catch (_: Exception) {
            null
        }

        val smallIconRes = getDrawableRes(context, "notification_icon", R.drawable.notification_icon)
        val accentColor = if (isDark) Color.parseColor("#0F4D44") else if (isCafe) Color.parseColor("#6F4E37") else if (isBordeaux) Color.parseColor("#7F1734") else Color.parseColor("#00798E")
        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(smallIconRes)
            .setColor(accentColor)
            .setShowWhen(false)
        if (largeIcon != null) {
            builder.setLargeIcon(largeIcon)
        }
        val notification = builder
            .setContentTitle("$nextName · $nextTime")
            .setContentText("${nextCountdown.ifEmpty { "À l'heure" }} · $cityName")
            .setSubText(formattedGregorian)
            .setCustomContentView(collapsedViews)
            .setCustomBigContentView(expandedViews)
            .setStyle(NotificationCompat.DecoratedCustomViewStyle())
            .setContentIntent(pendingLaunch)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .build()

        val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        mgr.notify(NOTIFICATION_ID, notification)
    }

    fun cancelOngoingNotification(context: Context) {
        val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        mgr.cancel(NOTIFICATION_ID)
    }
}
