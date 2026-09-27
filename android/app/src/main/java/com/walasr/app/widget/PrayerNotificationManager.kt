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
import androidx.core.app.NotificationCompat
import com.walasr.app.MainActivity
import com.walasr.app.R
import org.json.JSONObject

object PrayerNotificationManager {

    const val CHANNEL_ID = "wal_asr_ongoing_prayer"
    const val NOTIFICATION_ID = 1001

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
        ensureChannel(context)

        val cityName = json.optString("cityName", "Wal-Asr")
        val hijriDate = json.optString("hijriDate", "")
        val gregorianDate = json.optString("gregorianDate", "")
        val nextKey = json.optString("nextPrayerKey", "fajr").lowercase()
        val nextName = json.optString("nextPrayerName", "Fajr")
        val nextCountdown = json.optString("nextPrayerCountdown", "")

        val times = json.optJSONObject("times")
        val fajr = times?.optString("fajr", "--:--") ?: "--:--"
        val sunrise = times?.optString("sunrise", "--:--") ?: "--:--"
        val dhuhr = times?.optString("dhuhr", "--:--") ?: "--:--"
        val asr = times?.optString("asr", "--:--") ?: "--:--"
        val maghrib = times?.optString("maghrib", "--:--") ?: "--:--"
        val isha = times?.optString("isha", "--:--") ?: "--:--"

        val nextTime = when (nextKey) {
            "fajr" -> fajr
            "sunrise" -> sunrise
            "dhuhr" -> dhuhr
            "asr" -> asr
            "maghrib" -> maghrib
            "isha" -> isha
            else -> fajr
        }

        val labels = json.optJSONObject("prayerLabels")
        val labelFajr = labels?.optString("fajr", "Fajr") ?: "Fajr"
        val labelSunrise = labels?.optString("sunrise", "Chourouq") ?: "Chourouq"
        val labelDhuhr = labels?.optString("dhuhr", "Dhouhr") ?: "Dhouhr"
        val labelAsr = labels?.optString("asr", "Asr") ?: "Asr"
        val labelMaghrib = labels?.optString("maghrib", "Maghrib") ?: "Maghrib"
        val labelIsha = labels?.optString("isha", "Icha") ?: "Icha"

        val nextPrayerHeader = json.optString("nextPrayerHeader", "PROCHAINE PRIÈRE")

        val nightMask = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
        val isDark = nightMask == Configuration.UI_MODE_NIGHT_YES

        val subColor = if (isDark) Color.parseColor("#A1A7B4") else Color.parseColor("#475569")
        val goldColor = if (isDark) Color.parseColor("#F59E0B") else Color.parseColor("#D97706")
        val heroBgRes = if (isDark) R.drawable.widget_badge_emerald_dark else R.drawable.widget_badge_emerald_light
        val heroLabelColor = if (isDark) Color.parseColor("#62B89A") else Color.parseColor("#1F5F4A")
        val heroNameColor = if (isDark) Color.parseColor("#F8FAFC") else Color.parseColor("#1A1814")
        val heroCountdownColor = if (isDark) Color.parseColor("#F8FAFC") else Color.parseColor("#1F5F4A")

        // 1. Collapsed RemoteViews: City + Hijri Date + Next Prayer Hero Strip
        val collapsedViews = RemoteViews(context.packageName, R.layout.notification_prayer_collapsed)
        collapsedViews.setTextViewText(R.id.notif_collapsed_location, cityName)
        collapsedViews.setTextColor(R.id.notif_collapsed_location, subColor)
        collapsedViews.setTextViewText(R.id.notif_collapsed_hijri, hijriDate)
        collapsedViews.setTextColor(R.id.notif_collapsed_hijri, goldColor)
        collapsedViews.setInt(R.id.notif_collapsed_next_strip, "setBackgroundResource", heroBgRes)
        collapsedViews.setTextViewText(R.id.notif_collapsed_next_label, nextPrayerHeader)
        collapsedViews.setTextColor(R.id.notif_collapsed_next_label, heroLabelColor)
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
        expandedViews.setTextViewText(R.id.notif_exp_next_label, nextPrayerHeader)
        expandedViews.setTextColor(R.id.notif_exp_next_label, heroLabelColor)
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

        val inactiveBg = if (isDark) R.drawable.widget_badge_anthracite_dark else R.drawable.widget_badge_anthracite_light
        val activeBg = if (isDark) R.drawable.widget_row_highlight_dark else R.drawable.widget_row_highlight_light
        val inactiveNameColor = if (isDark) Color.parseColor("#A1A7B4") else Color.parseColor("#475569")
        val inactiveTimeColor = if (isDark) Color.parseColor("#F8FAFC") else Color.parseColor("#1A1814")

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

        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.notification_icon)
            .setColor(Color.parseColor("#1F5F4A"))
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
