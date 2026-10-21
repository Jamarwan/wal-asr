package com.walasr.app.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import com.airbnb.lottie.LottieCompositionFactory
import com.airbnb.lottie.LottieDrawable

/**
 * LottieWidgetHelper — Rendu haute fidélité des animations Lottie Meteocons / Astro
 * vers des Bitmaps pour les RemoteViews des widgets Android Wal-Asr.
 * Miroir exact des composants React Native WeatherLottieIcon et AstroLottie.
 */
object LottieWidgetHelper {

    private val bitmapCache = mutableMapOf<String, Bitmap>()

    /**
     * Résout le nom exact du fichier Lottie Meteocons selon le conditionCode et le jour/nuit.
     * Mappage 100% identique à src/components/WeatherLottieIcon.tsx
     */
    fun resolveWeatherLottieName(conditionCode: Int, isDay: Boolean): String {
        return when {
            conditionCode in 200..232 -> {
                when (conditionCode) {
                    212 -> if (isDay) "thunderstorms-extreme-day" else "thunderstorms-extreme-night"
                    210 -> if (isDay) "thunderstorms-day" else "thunderstorms-night"
                    else -> if (isDay) "thunderstorms-day-rain" else "thunderstorms-night-rain"
                }
            }
            conditionCode in 300..321 -> "drizzle"
            conditionCode in 500..501 -> if (isDay) "partly-cloudy-day-rain" else "partly-cloudy-night-rain"
            conditionCode in 502..504 -> if (isDay) "overcast-day-rain" else "overcast-night-rain"
            conditionCode in 511..531 -> "rain"
            conditionCode in 611..613 -> "sleet"
            conditionCode in 600..622 -> "snow"
            conditionCode == 701 || conditionCode == 741 -> if (isDay) "fog-day" else "fog-night"
            conditionCode == 711 -> "smoke"
            conditionCode == 721 -> if (isDay) "haze-day" else "haze-night"
            conditionCode == 751 || conditionCode == 761 || conditionCode == 762 -> if (isDay) "dust-day" else "dust-night"
            conditionCode == 800 -> if (isDay) "clear-day" else "clear-night"
            conditionCode == 801 -> if (isDay) "mostly-clear-day" else "mostly-clear-night"
            conditionCode == 802 -> if (isDay) "partly-cloudy-day" else "partly-cloudy-night"
            conditionCode == 803 -> "overcast"
            conditionCode == 804 -> if (isDay) "overcast-day" else "overcast-night"
            else -> if (isDay) "clear-day" else "clear-night"
        }
    }

    /**
     * Résout le nom exact du fichier Lottie pour une prière ou éphéméride selon la clé et le mode sombre.
     * Mappage 100% fidèle aux composants React Native AstroLottie et PrayerTimesList.
     */
    fun resolvePrayerLottieName(prayerKey: String, isDark: Boolean = false): String {
        val base = when (prayerKey.lowercase()) {
            "fajr" -> "sunrise"
            "sunrise", "chourouq" -> "clear-day"
            "dhuhr" -> "clear-day"
            "asr" -> "clear-day"
            "maghrib" -> "sunset"
            "isha" -> "clear-night"
            "middleofthenight", "midnight" -> "clear-night"
            "lastthirdofthenight", "tahajjud" -> "clear-night"
            else -> if (isDark) "clear-night" else "clear-day"
        }
        if (isDark && (base == "sunrise" || base == "sunset")) {
            return "$base-dark"
        }
        return base
    }

    /**
     * Rend une animation Lottie du dossier assets/weather-lottie en Bitmap.
     *
     * @param context Contexte Android
     * @param lottieName Nom du fichier JSON (sans extension .json)
     * @param sizePx Taille en pixels carrés du Bitmap
     * @param progress Position de l'animation (0.0 à 1.0, défaut = 0.5f pour capturer la plénitude de l'icône)
     */
    fun renderLottieBitmap(
        context: Context,
        lottieName: String,
        sizePx: Int,
        progress: Float = 0.5f
    ): Bitmap? {
        // Pour les animations d'orage, le calque Lightning Bolt clignote et est à 0% d'opacité à progress=0.5 (frame 180).
        // À progress=0.08f (frame 29), l'éclair d'orage est à 100% d'opacité, éclatant et parfaitement visible.
        val targetProgress = if (progress == 0.5f && lottieName.startsWith("thunderstorms")) 0.08f else progress
        val cacheKey = "$lottieName-$sizePx-$targetProgress"
        bitmapCache[cacheKey]?.let { return it }

        return try {
            val assetPath = "weather-lottie/$lottieName.json"
            val result = LottieCompositionFactory.fromAssetSync(context, assetPath)
            val composition = result.value ?: return null

            val drawable = LottieDrawable().apply {
                this.composition = composition
                this.progress = targetProgress
                setBounds(0, 0, sizePx, sizePx)
            }

            val bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bitmap)
            drawable.draw(canvas)

            bitmapCache[cacheKey] = bitmap
            bitmap
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }
}
