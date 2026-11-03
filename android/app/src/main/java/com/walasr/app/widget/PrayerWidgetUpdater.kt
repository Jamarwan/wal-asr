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
    val activeNameAr: String = "",
    val dynamicProgressPercent: Int = 50,
    val previousPrayerSummary: String = "",
    val progressPercentText: String = "",
    val deltaCountdownText: String = ""
)

object PrayerWidgetUpdater {

    fun parseTimeToMinutes(timeStr: String?): Int? {
        if (timeStr.isNullOrBlank()) return null
        val asciiStr = WidgetTypographyRenderer.toAsciiDigits(timeStr)
        val parts = asciiStr.trim().split(":")
        if (parts.size >= 2) {
            val h = parts[0].toIntOrNull() ?: return null
            val m = parts[1].toIntOrNull() ?: return null
            return h * 60 + m
        }
        return null
    }

    private fun toArabicDigits(str: String): String {
        return WidgetTypographyRenderer.toArabicDigits(str)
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
                activeHeader = fallbackHeader,
                previousPrayerSummary = json.optString("previousPrayerSummary", ""),
                progressPercentText = json.optString("progressPercentText", "")
            )
        }

        val now = Calendar.getInstance()
        val nowMinute = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
        val nowSeconds = now.get(Calendar.SECOND)

        val fajrMin = parseTimeToMinutes(timesObj.optString("fajr")) ?: (5 * 60 + 30)
        val sunriseMin = parseTimeToMinutes(timesObj.optString("sunrise")) ?: (7 * 60)
        val dhuhrMin = parseTimeToMinutes(timesObj.optString("dhuhr")) ?: (13 * 60)
        val asrMin = parseTimeToMinutes(timesObj.optString("asr")) ?: (16 * 60 + 30)
        val maghribMin = parseTimeToMinutes(timesObj.optString("maghrib")) ?: (19 * 60)
        val ishaMin = parseTimeToMinutes(timesObj.optString("isha")) ?: (20 * 60 + 30)

        val midnightStr = timesObj.optString("middleOfTheNight").ifEmpty { timesObj.optString("middleofthenight") }
        val midnightMin = parseTimeToMinutes(midnightStr)

        val tahajjudStr = timesObj.optString("lastThirdOfTheNight").ifEmpty { timesObj.optString("lastthirdofthenight") }
        val tahajjudMin = parseTimeToMinutes(tahajjudStr)

        var nextKey = ""
        var nextMinute = -1
        var prevKey = ""
        var prevMinute = -1
        var isTomorrow = false

        if (nowMinute < ishaMin) {
            if (nowMinute < fajrMin) {
                if (midnightMin != null && nowMinute < midnightMin) {
                    nextKey = "middleOfTheNight"
                    nextMinute = midnightMin
                    prevKey = "isha"
                    prevMinute = ishaMin - 24 * 60
                } else if (tahajjudMin != null && nowMinute < tahajjudMin) {
                    nextKey = "lastThirdOfTheNight"
                    nextMinute = tahajjudMin
                    prevKey = if (midnightMin != null) "middleOfTheNight" else "isha"
                    prevMinute = midnightMin ?: (ishaMin - 24 * 60)
                } else {
                    nextKey = "fajr"
                    nextMinute = fajrMin
                    prevKey = if (tahajjudMin != null) "lastThirdOfTheNight" else if (midnightMin != null) "middleOfTheNight" else "isha"
                    prevMinute = tahajjudMin ?: midnightMin ?: (ishaMin - 24 * 60)
                }
            } else if (nowMinute < sunriseMin) {
                nextKey = "sunrise"
                nextMinute = sunriseMin
                prevKey = "fajr"
                prevMinute = fajrMin
            } else if (nowMinute < dhuhrMin) {
                nextKey = "dhuhr"
                nextMinute = dhuhrMin
                prevKey = "sunrise"
                prevMinute = sunriseMin
            } else if (nowMinute < asrMin) {
                nextKey = "asr"
                nextMinute = asrMin
                prevKey = "dhuhr"
                prevMinute = dhuhrMin
            } else if (nowMinute < maghribMin) {
                nextKey = "maghrib"
                nextMinute = maghribMin
                prevKey = "asr"
                prevMinute = asrMin
            } else {
                nextKey = "isha"
                nextMinute = ishaMin
                prevKey = "maghrib"
                prevMinute = maghribMin
            }
        } else {
            // Après l'Icha : transition nocturne (Milieu de la nuit -> Dernier tiers -> Fajr demain)
            if (midnightMin != null && midnightMin > 12 * 60 && nowMinute < midnightMin) {
                nextKey = "middleOfTheNight"
                nextMinute = midnightMin
                prevKey = "isha"
                prevMinute = ishaMin
                isTomorrow = false
            } else if (midnightMin != null && midnightMin < 12 * 60) {
                nextKey = "middleOfTheNight"
                nextMinute = midnightMin
                prevKey = "isha"
                prevMinute = ishaMin
                isTomorrow = true
            } else if (tahajjudMin != null) {
                nextKey = "lastThirdOfTheNight"
                nextMinute = tahajjudMin
                prevKey = if (midnightMin != null) "middleOfTheNight" else "isha"
                prevMinute = midnightMin ?: ishaMin
                isTomorrow = true
            } else {
                nextKey = "fajr"
                nextMinute = fajrMin
                prevKey = "isha"
                prevMinute = ishaMin
                isTomorrow = true
            }
        }

        val diffMinutes = if (!isTomorrow) {
            nextMinute - nowMinute
        } else {
            (24 * 60 - nowMinute) + nextMinute
        }

        val millisUntilNext = ((diffMinutes * 60) - nowSeconds).coerceAtLeast(1) * 1000L

        // Progression dynamique (%)
        val totalSpan = if (!isTomorrow) {
            (nextMinute - prevMinute).coerceAtLeast(1)
        } else {
            ((24 * 60 + nextMinute) - prevMinute).coerceAtLeast(1)
        }
        val elapsed = (nowMinute - prevMinute).coerceIn(0, totalSpan)
        val dynamicProgressPercent = ((elapsed.toFloat() / totalSpan.toFloat()) * 100).toInt().coerceIn(0, 100)
        val isFriday = json.optBoolean("isFriday", false) || Calendar.getInstance().get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY

        // Nom localisé de la prière
        val isNextDhuhr = nextKey.equals("dhuhr", ignoreCase = true) || nextKey.equals("joumoua", ignoreCase = true) || nextKey.equals("jumuah", ignoreCase = true)
        val prayerName = if (isNextDhuhr && isFriday) {
            if (language == "ar") "الجمعة" else if (language == "en") "Jumu'ah" else "Joumou'a"
        } else {
            labelsObj?.optString(nextKey)?.takeIf { it.isNotEmpty() }
                ?: when (nextKey.lowercase()) {
                    "fajr" -> if (language == "ar") "الفجر" else "Fajr"
                    "sunrise", "chourouq" -> if (language == "ar") "الشروق" else if (language == "en") "Sunrise" else "Chourouq"
                    "dhuhr", "joumoua", "jumuah" -> if (language == "ar") "الظهر" else if (language == "en") "Dhuhr" else "Dhouhr"
                    "asr" -> if (language == "ar") "العصر" else "Asr"
                    "maghrib" -> if (language == "ar") "المغرب" else "Maghrib"
                    "isha" -> if (language == "ar") "العشاء" else if (language == "en") "Isha" else "Icha"
                    "middleofthenight" -> if (language == "ar") "منتصف الليل" else if (language == "en") "Midnight" else "Milieu de la nuit"
                    "lastthirdofthenight" -> if (language == "ar") "الثلث الأخير" else if (language == "en") "Last 3rd" else "Dernier tiers"
                    else -> fallbackName
                }
        }

        val prayerTime = timesObj.optString(nextKey).ifEmpty {
            when (nextKey.lowercase()) {
                "middleofthenight" -> midnightStr
                "lastthirdofthenight" -> tahajjudStr
                else -> "--:--"
            }
        }.ifEmpty { "--:--" }

        // Texte du compte à rebours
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

        val activeHeader = when (nextKey.lowercase()) {
            "sunrise", "chourouq" -> ""
            "middleofthenight" -> ""
            "lastthirdofthenight" -> ""
            else -> when (language) {
                "ar" -> "الصلاة القادمة"
                "en" -> "NEXT PRAYER"
                else -> "PROCHAINE PRIÈRE"
            }
        }

        val arabicNames = mapOf(
            "fajr" to "الفجر",
            "sunrise" to "الشروق",
            "dhuhr" to if (isFriday) "الجمعة" else "الظهر",
            "joumoua" to "الجمعة",
            "jumuah" to "الجمعة",
            "asr" to "العصر",
            "maghrib" to "المغرب",
            "isha" to "العشاء",
            "middleofthenight" to "منتصف الليل",
            "lastthirdofthenight" to "الثلث الأخير"
        )
        val arName = arabicNames[nextKey.lowercase()] ?: ""
        val activeNameBilingual = if (language != "ar" && arName.isNotEmpty()) {
            "$prayerName  $arName"
        } else {
            prayerName
        }

        val isPrevDhuhr = prevKey.equals("dhuhr", ignoreCase = true) || prevKey.equals("joumoua", ignoreCase = true) || prevKey.equals("jumuah", ignoreCase = true)
        val prevName = if (isPrevDhuhr && isFriday) {
            if (language == "ar") "الجمعة" else if (language == "en") "Jumu'ah" else "Joumou'a"
        } else {
            labelsObj?.optString(prevKey)?.takeIf { it.isNotEmpty() }
                ?: when (prevKey.lowercase()) {
                    "fajr" -> if (language == "ar") "الفجر" else "Fajr"
                    "sunrise", "chourouq" -> if (language == "ar") "الشروق" else if (language == "en") "Sunrise" else "Chourouq"
                    "dhuhr", "joumoua", "jumuah" -> if (language == "ar") "الظهر" else if (language == "en") "Dhuhr" else "Dhouhr"
                    "asr" -> if (language == "ar") "العصر" else "Asr"
                    "maghrib" -> if (language == "ar") "المغرب" else "Maghrib"
                    "isha" -> if (language == "ar") "العشاء" else if (language == "en") "Isha" else "Icha"
                    "middleofthenight" -> if (language == "ar") "منتصف الليل" else if (language == "en") "Midnight" else "Milieu nuit"
                    "lastthirdofthenight" -> if (language == "ar") "الثلث الأخير" else if (language == "en") "Last 3rd" else "Dernier tiers"
                    else -> "Fajr"
                }
        }
        val prevTime = timesObj.optString(prevKey).ifEmpty {
            when (prevKey.lowercase()) {
                "middleofthenight" -> midnightStr
                "lastthirdofthenight" -> tahajjudStr
                else -> ""
            }
        }.ifEmpty { "" }
        val formattedPrevTime = if (language == "ar") WidgetTypographyRenderer.toArabicDigits(prevTime) else prevTime
        val computedPrevSummary = if (prevTime.isNotEmpty() && prevTime != "--:--") "$prevName · $formattedPrevTime" else prevName
        val finalPrevSummary = computedPrevSummary.ifEmpty { json.optString("previousPrayerSummary") }

        val computedPercentText = when (language) {
            "ar" -> "${toArabicDigits(dynamicProgressPercent.toString())}٪ منقضٍ"
            "en" -> "$dynamicProgressPercent% elapsed"
            else -> "$dynamicProgressPercent% écoulé"
        }
        val finalPercentText = computedPercentText.ifEmpty { json.optString("progressPercentText") }

        val deltaCountdown = when {
            diffMinutes <= 0 -> {
                when (language) {
                    "ar" -> "الآن"
                    "en" -> "Now"
                    else -> "Maintenant"
                }
            }
            diffMinutes < 60 -> {
                when (language) {
                    "ar" -> "- ${toArabicDigits(diffMinutes.toString())} د"
                    "en" -> "- ${diffMinutes} min"
                    else -> "- $diffMinutes min"
                }
            }
            else -> {
                val h = diffMinutes / 60
                val m = diffMinutes % 60
                val mStr = if (m < 10) "0$m" else "$m"
                when (language) {
                    "ar" -> {
                        val arMStr = if (m < 10) "٠${toArabicDigits(m.toString())}" else toArabicDigits(m.toString())
                        if (m == 0) "- ${toArabicDigits(h.toString())} س" else "- ${toArabicDigits(h.toString())}:${arMStr}"
                    }
                    "en" -> if (m == 0) "- ${h}h" else "- ${h}h$mStr"
                    else -> if (m == 0) "- ${h}h" else "- ${h}h$mStr"
                }
            }
        }

        val isAfterIshaOrBeforeFajr = nowMinute < fajrMin || nowMinute >= ishaMin
        val isNocturnalAstronomicalTarget = isAfterIshaOrBeforeFajr && (
            nextKey.equals("middleOfTheNight", ignoreCase = true) ||
            nextKey.equals("lastThirdOfTheNight", ignoreCase = true)
        )

        val finalDeltaCountdown = if (isNocturnalAstronomicalTarget) {
            val nocturnalTargetLabel = when (nextKey.lowercase()) {
                "middleofthenight" -> if (language == "ar") "منتصف الليل" else if (language == "en") "Midnight" else "Milieu nuit"
                "lastthirdofthenight" -> if (language == "ar") "الثلث الأخير" else if (language == "en") "Last 3rd" else "Dernier tiers"
                else -> ""
            }
            if (nocturnalTargetLabel.isNotEmpty()) {
                if (diffMinutes <= 0) {
                    when (language) {
                        "ar" -> "$nocturnalTargetLabel (الآن)"
                        "en" -> "$nocturnalTargetLabel (Now)"
                        else -> "$nocturnalTargetLabel (Maintenant)"
                    }
                } else {
                    "$nocturnalTargetLabel ($deltaCountdown)"
                }
            } else {
                deltaCountdown
            }
        } else {
            deltaCountdown
        }

        val activePrayerTime = if (language == "ar") WidgetTypographyRenderer.toArabicDigits(prayerTime) else prayerTime

        return DynamicPrayerState(
            activeKey = nextKey,
            activeName = prayerName,
            activeTime = activePrayerTime,
            countdownText = countdown,
            millisUntilNext = millisUntilNext,
            activeHeader = activeHeader,
            activeNameBilingual = activeNameBilingual,
            activeNameAr = arName,
            dynamicProgressPercent = dynamicProgressPercent,
            previousPrayerSummary = finalPrevSummary,
            progressPercentText = finalPercentText,
            deltaCountdownText = finalDeltaCountdown
        )
    }

    /**
     * Schedules the next widget refresh on the next minute boundary (finest cadence Android
     * allows for widgets: updatePeriodMillis is floored at 30 min, and RemoteViews are not
     * meant to be redrawn every second), or at the exact next prayer time if it comes sooner.
     * Uses an exact alarm when the permission is granted, otherwise an inexact idle-safe one.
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

            val nowMs = System.currentTimeMillis()
            val nextMinuteMs = (nowMs / 60_000L + 1L) * 60_000L
            val nextPrayerMs = nowMs + millisUntilNext.coerceAtLeast(1_000L)
            val triggerAt = minOf(nextMinuteMs, nextPrayerMs)

            val canExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmManager.canScheduleExactAlarms()
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (canExact) {
                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC, triggerAt, pendingIntent)
                } else {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC, triggerAt, pendingIntent)
                }
            } else {
                alarmManager.set(AlarmManager.RTC, triggerAt, pendingIntent)
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
}
