package com.walasr.app.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONObject
import java.util.Calendar

data class DynamicPrayerState(
    val activeKey: String,
    val activeName: String,
    val activeTime: String,
    val countdownText: String,
    val millisUntilNext: Long,
    val activeHeader: String = "PROCHAINE PRIÈRE",
    val activeNameBilingual: String = "",
    val activeNameAr: String = ""
)

object PrayerWidgetUpdater {

    fun parseTimeToMinutes(timeStr: String?): Int? {
        if (timeStr.isNullOrBlank()) return null
        val parts = timeStr.trim().split(":")
        if (parts.size >= 2) {
            val h = parts[0].toIntOrNull() ?: return null
            val m = parts[1].toIntOrNull() ?: return null
            return h * 60 + m
        }
        return null
    }

    private fun toArabicDigits(str: String): String {
        val arabicZero = '\u0660'
        return str.map { ch ->
            if (ch in '0'..'9') (arabicZero + (ch - '0')) else ch
        }.joinToString("")
    }

    fun computeCurrentPrayerState(json: JSONObject): DynamicPrayerState {
        val fallbackKey = json.optString("nextPrayerKey", "dhuhr").lowercase()
        val fallbackName = json.optString("nextPrayerName", "Dhouhr")
        val fallbackCountdown = json.optString("nextPrayerCountdown", "")
        val timesObj = json.optJSONObject("times")
        val labelsObj = json.optJSONObject("prayerLabels")
        val language = json.optString("language", "fr").lowercase()

        val fallbackHeader = if (fallbackKey == "sunrise") {
            when (language) {
                "ar" -> "شروق الشمس"
                "en" -> "SUNRISE"
                else -> "LEVER DU SOLEIL"
            }
        } else {
            json.optString("nextPrayerHeader", if (language == "ar") "الصلاة القادمة" else if (language == "en") "NEXT PRAYER" else "PROCHAINE PRIÈRE")
        }

        if (timesObj == null) {
            return DynamicPrayerState(
                activeKey = fallbackKey,
                activeName = fallbackName,
                activeTime = "",
                countdownText = fallbackCountdown,
                millisUntilNext = 60000L,
                activeHeader = fallbackHeader
            )
        }

        val prayerKeys = listOf("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")
        val prayerMinutes = prayerKeys.map { key ->
            Pair(key, parseTimeToMinutes(timesObj.optString(key)))
        }

        val now = Calendar.getInstance()
        val nowMinute = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
        val nowSeconds = now.get(Calendar.SECOND)

        // Find next prayer today
        var nextKey = ""
        var nextMinute = -1
        var isTomorrow = false

        for (pair in prayerMinutes) {
            val m = pair.second
            if (m != null && m > nowMinute) {
                nextKey = pair.first
                nextMinute = m
                break
            }
        }

        // If all prayers today have passed, next is Fajr tomorrow
        if (nextKey.isEmpty()) {
            val fajrMin = prayerMinutes.firstOrNull { it.first == "fajr" }?.second ?: (5 * 60 + 30)
            nextKey = "fajr"
            nextMinute = fajrMin
            isTomorrow = true
        }

        val diffMinutes = if (!isTomorrow) {
            nextMinute - nowMinute
        } else {
            (24 * 60 - nowMinute) + nextMinute
        }

        val millisUntilNext = ((diffMinutes * 60) - nowSeconds).coerceAtLeast(1) * 1000L

        // Localized prayer name
        val prayerName = labelsObj?.optString(nextKey)?.takeIf { it.isNotEmpty() }
            ?: when (nextKey) {
                "fajr" -> if (language == "ar") "الفجر" else "Fajr"
                "sunrise" -> if (language == "ar") "الشروق" else if (language == "en") "Sunrise" else "Chourouq"
                "dhuhr" -> if (language == "ar") "الظهر" else if (language == "en") "Dhuhr" else "Dhouhr"
                "asr" -> if (language == "ar") "العصر" else "Asr"
                "maghrib" -> if (language == "ar") "المغرب" else "Maghrib"
                "isha" -> if (language == "ar") "العشاء" else if (language == "en") "Isha" else "Icha"
                else -> fallbackName
            }

        val prayerTime = timesObj.optString(nextKey, "--:--")

        // Formatted countdown text
        val countdown = when {
            diffMinutes <= 0 -> {
                when (language) {
                    "ar" -> "الآن"
                    "en" -> "Now"
                    else -> "Maintenant"
                }
            }
            diffMinutes < 60 -> {
                when (language) {
                    "ar" -> "خلال ${toArabicDigits(diffMinutes.toString())} د"
                    "en" -> "in ${diffMinutes}m"
                    else -> "dans $diffMinutes min"
                }
            }
            else -> {
                val h = diffMinutes / 60
                val m = diffMinutes % 60
                when (language) {
                    "ar" -> if (m == 0) "خلال ${toArabicDigits(h.toString())} س" else "خلال ${toArabicDigits(h.toString())} س ${toArabicDigits(m.toString())} د"
                    "en" -> if (m == 0) "in ${h}h" else "in ${h}h ${m}m"
                    else -> if (m == 0) "dans ${h} h" else "dans ${h} h ${m} min"
                }
            }
        }

        val activeHeader = if (nextKey == "sunrise") {
            when (language) {
                "ar" -> "شروق الشمس"
                "en" -> "SUNRISE"
                else -> "LEVER DU SOLEIL"
            }
        } else {
            when (language) {
                "ar" -> "الصلاة القادمة"
                "en" -> "NEXT PRAYER"
                else -> "PROCHAINE PRIÈRE"
            }
        }

        val arabicNames = mapOf(
            "fajr" to "الفجر",
            "sunrise" to "الشروق",
            "dhuhr" to "الظهر",
            "asr" to "العصر",
            "maghrib" to "المغرب",
            "isha" to "العشاء"
        )
        val arName = arabicNames[nextKey] ?: ""
        val activeNameBilingual = if (language != "ar" && arName.isNotEmpty()) {
            "$prayerName  $arName"
        } else {
            prayerName
        }

        return DynamicPrayerState(
            activeKey = nextKey,
            activeName = prayerName,
            activeTime = prayerTime,
            countdownText = countdown,
            millisUntilNext = millisUntilNext,
            activeHeader = activeHeader,
            activeNameBilingual = activeNameBilingual,
            activeNameAr = arName
        )
    }

    /**
     * Schedules an alarm to refresh the widgets at the exact time of the next prayer,
     * or within 15 minutes to keep countdowns updated.
     */
    fun scheduleNextAlarm(context: Context, millisUntilNext: Long) {
        try {
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val intent = Intent(context, PrayerWidgetProvider::class.java).apply {
                action = PrayerWidgetProvider.ACTION_REFRESH
            }
            val pendingIntent = PendingIntent.getBroadcast(
                context,
                9999,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            // Refresh at next prayer time or maximum 15 minutes delay
            val delayMillis = millisUntilNext.coerceIn(30_000L, 15 * 60_000L)
            val triggerAt = System.currentTimeMillis() + delayMillis

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC, triggerAt, pendingIntent)
            } else {
                alarmManager.set(AlarmManager.RTC, triggerAt, pendingIntent)
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
}
