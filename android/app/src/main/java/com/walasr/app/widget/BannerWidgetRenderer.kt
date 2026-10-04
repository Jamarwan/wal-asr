package com.walasr.app.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import org.json.JSONObject
import java.util.Calendar
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

/**
 * BannerWidgetRenderer — Moteur de rendu natif Android Canvas pour la Bannière Céleste Dynamique.
 * Reproduit fidèlement le composant DynamicBanner de l'application :
 *  - Ciel astronomique dynamique selon la hauteur du soleil (aube, zénith, crépuscule, nuit obsidienne).
 *  - Astres célestes (Soleil étincelant le jour, Lune & étoiles étincelantes la nuit).
 *  - Silhouettes vectorielles des dunes sahariennes et de l'architecture islamique (BANNER_BG1).
 *  - Dégradé protecteur pour garantir la lisibilité des textes et pastilles météo/prière.
 */
object BannerWidgetRenderer {

    // Cache pour éviter de recalculer inutilement le Bitmap dans la même tranche horaire
    private var cachedBitmap: Bitmap? = null
    private var lastRenderSlot: Long = -1L
    private var lastRenderWidth: Int = 0
    private var lastRenderHeight: Int = 0

    // Paliers de ciel selon la hauteur du soleil (degrés d'élévation) - Tableau officiel de DynamicBanner
    private data class SkyStep(val alt: Float, val top: Int, val mid: Int, val bot: Int, val starAlpha: Float)

    private val SKY_STEPS = arrayOf(
        SkyStep(50f, Color.parseColor("#0D47A1"), Color.parseColor("#1976D2"), Color.parseColor("#90CAF9"), 0.0f),
        SkyStep(20f, Color.parseColor("#1565C0"), Color.parseColor("#2196F3"), Color.parseColor("#B3E5FC"), 0.0f),
        SkyStep(6f,  Color.parseColor("#1A4F8C"), Color.parseColor("#4A97D0"), Color.parseColor("#FCE4A0"), 0.0f),
        SkyStep(1f,  Color.parseColor("#0F2044"), Color.parseColor("#C0561A"), Color.parseColor("#FF8C00"), 0.08f),
        SkyStep(0f,  Color.parseColor("#0C1A3A"), Color.parseColor("#8B2E0A"), Color.parseColor("#E85C0A"), 0.20f),
        SkyStep(-3f, Color.parseColor("#090F2A"), Color.parseColor("#5A2050"), Color.parseColor("#C04028"), 0.35f),
        SkyStep(-6f, Color.parseColor("#060A20"), Color.parseColor("#2A1A48"), Color.parseColor("#6A2030"), 0.55f),
        SkyStep(-12f, Color.parseColor("#05091A"), Color.parseColor("#0A1428"), Color.parseColor("#111D38"), 0.85f),
        SkyStep(-18f, Color.parseColor("#0B131E"), Color.parseColor("#0B131E"), Color.parseColor("#0B131E"), 1.0f)
    )

    private fun lerpColor(c1: Int, c2: Int, t: Float): Int {
        val clampedT = t.coerceIn(0f, 1f)
        val a = (Color.alpha(c1) + (Color.alpha(c2) - Color.alpha(c1)) * clampedT).toInt()
        val r = (Color.red(c1) + (Color.red(c2) - Color.red(c1)) * clampedT).toInt()
        val g = (Color.green(c1) + (Color.green(c2) - Color.green(c1)) * clampedT).toInt()
        val b = (Color.blue(c1) + (Color.blue(c2) - Color.blue(c1)) * clampedT).toInt()
        return Color.argb(a, r, g, b)
    }

    private fun interpolateSky(alt: Float): Triple<Int, Int, Int> {
        if (alt >= SKY_STEPS.first().alt) {
            val s = SKY_STEPS.first()
            return Triple(s.top, s.mid, s.bot)
        }
        if (alt <= SKY_STEPS.last().alt) {
            val s = SKY_STEPS.last()
            return Triple(s.top, s.mid, s.bot)
        }
        for (i in 0 until SKY_STEPS.size - 1) {
            val hi = SKY_STEPS[i]
            val lo = SKY_STEPS[i + 1]
            if (alt <= hi.alt && alt >= lo.alt) {
                val t = (hi.alt - alt) / (hi.alt - lo.alt)
                val top = lerpColor(hi.top, lo.top, t)
                val mid = lerpColor(hi.mid, lo.mid, t)
                val bot = lerpColor(hi.bot, lo.bot, t)
                return Triple(top, mid, bot)
            }
        }
        val last = SKY_STEPS.last()
        return Triple(last.top, last.mid, last.bot)
    }

    /**
     * Calcule la hauteur solaire continue (-25° à +60°) à partir des heures de prière réelles.
     */
    fun computeSunAltitude(now: Calendar, json: JSONObject): Float {
        val times = json.optJSONObject("times")
        val currentMinutes = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)

        val fajrMin = PrayerWidgetUpdater.parseTimeToMinutes(times?.optString("fajr")) ?: (5 * 60 + 45)
        val sunriseMin = PrayerWidgetUpdater.parseTimeToMinutes(times?.optString("sunrise")) ?: (7 * 60 + 5)
        val dhuhrMin = PrayerWidgetUpdater.parseTimeToMinutes(times?.optString("dhuhr")) ?: (13 * 60 + 15)
        val maghribMin = PrayerWidgetUpdater.parseTimeToMinutes(times?.optString("maghrib")) ?: (19 * 60 + 15)
        val ishaMin = PrayerWidgetUpdater.parseTimeToMinutes(times?.optString("isha")) ?: (20 * 60 + 30)

        return when {
            // Plein jour : entre lever et coucher du soleil
            currentMinutes in sunriseMin..maghribMin -> {
                val daySpan = (maghribMin - sunriseMin).toFloat().coerceAtLeast(1f)
                val progress = (currentMinutes - sunriseMin).toFloat() / daySpan
                // Courbe sinusoïdale culminant au zénith à 60°
                (60f * sin(progress * PI)).toFloat()
            }
            // Aube / Fajr jusqu'au lever : transition de -18° à 0°
            currentMinutes in fajrMin until sunriseMin -> {
                val dawnSpan = (sunriseMin - fajrMin).toFloat().coerceAtLeast(1f)
                val progress = (currentMinutes - fajrMin).toFloat() / dawnSpan
                -18f + 18f * progress
            }
            // Crépuscule / Maghrib jusqu'à Icha : transition de 0° à -18°
            currentMinutes in maghribMin..ishaMin -> {
                val duskSpan = (ishaMin - maghribMin).toFloat().coerceAtLeast(1f)
                val progress = (currentMinutes - maghribMin).toFloat() / duskSpan
                -18f * progress
            }
            // Nuit profonde (après Icha ou avant Fajr)
            else -> -22f
        }
    }

    /**
     * Génère le Bitmap de la bannière céleste dynamique avec dunes et astres.
     */
    @Synchronized
    fun renderBannerBitmap(
        context: Context,
        targetWidth: Int = 800,
        targetHeight: Int = 360,
        sunAlt: Float,
        isNight: Boolean
    ): Bitmap {
        // Cache par créneau de 5 minutes pour optimiser batterie et mémoire
        val timeSlot = System.currentTimeMillis() / (5 * 60 * 1000L)
        if (cachedBitmap != null && lastRenderSlot == timeSlot && lastRenderWidth == targetWidth && lastRenderHeight == targetHeight) {
            return cachedBitmap!!
        }

        val bitmap = Bitmap.createBitmap(targetWidth, targetHeight, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val w = targetWidth.toFloat()
        val h = targetHeight.toFloat()

        // 1. Fond de ciel dynamique
        val (topColor, midColor, botColor) = interpolateSky(sunAlt)
        val skyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            shader = LinearGradient(
                0f, 0f, 0f, h * 0.95f,
                intArrayOf(topColor, midColor, botColor),
                floatArrayOf(0f, 0.55f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawRect(0f, 0f, w, h, skyPaint)

        // 2. Étoiles étincelantes si nuit ou crépuscule
        if (sunAlt < 0f) {
            val starAlphaFactor = ((-sunAlt) / 18f).coerceIn(0f, 1f)
            val starPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.WHITE
            }
            // Positions pseudo-aléatoires déterministes d'étoiles
            val starCoordinates = arrayOf(
                floatArrayOf(0.08f, 0.12f, 1.8f), floatArrayOf(0.18f, 0.22f, 1.4f), floatArrayOf(0.28f, 0.08f, 2.2f),
                floatArrayOf(0.38f, 0.18f, 1.6f), floatArrayOf(0.48f, 0.10f, 2.0f), floatArrayOf(0.58f, 0.25f, 1.5f),
                floatArrayOf(0.68f, 0.14f, 2.4f), floatArrayOf(0.78f, 0.20f, 1.8f), floatArrayOf(0.88f, 0.09f, 2.0f),
                floatArrayOf(0.94f, 0.22f, 1.6f), floatArrayOf(0.12f, 0.35f, 1.5f), floatArrayOf(0.84f, 0.38f, 1.9f),
                floatArrayOf(0.24f, 0.40f, 2.0f), floatArrayOf(0.72f, 0.42f, 1.7f), floatArrayOf(0.52f, 0.32f, 1.4f)
            )
            for (st in starCoordinates) {
                val sx = st[0] * w
                val sy = st[1] * h
                val sr = st[2]
                starPaint.alpha = (255 * starAlphaFactor * (0.6f + 0.4f * sin(sx + sy))).toInt().coerceIn(0, 255)
                canvas.drawCircle(sx, sy, sr, starPaint)
            }
        }

        // 3. Soleil le jour ou Lune la nuit
        if (sunAlt >= 0f) {
            // SOLEIL ÉTINCELANT
            val sunProgress = ((sunAlt) / 60f).coerceIn(0f, 1f)
            val sunX = w * 0.78f
            val sunY = h * (0.50f - 0.32f * sunProgress)
            val sunRadius = 24f

            // Halo corona
            val coronaPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                shader = RadialGradient(
                    sunX, sunY, sunRadius * 3.5f,
                    intArrayOf(Color.parseColor("#55FBBF24"), Color.parseColor("#22F59E0B"), Color.TRANSPARENT),
                    floatArrayOf(0f, 0.45f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawCircle(sunX, sunY, sunRadius * 3.5f, coronaPaint)

            // Disque solaire rayonnant
            val sunPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#FEF08A")
            }
            canvas.drawCircle(sunX, sunY, sunRadius, sunPaint)
        } else {
            // LUNE CRÉPUSCULAIRE / NOCTURNE
            val moonX = w * 0.82f
            val moonY = h * 0.24f
            val moonRadius = 20f

            // Halo doux de la lune
            val moonHalo = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                shader = RadialGradient(
                    moonX, moonY, moonRadius * 2.8f,
                    intArrayOf(Color.parseColor("#44E2E8F0"), Color.TRANSPARENT),
                    floatArrayOf(0f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawCircle(moonX, moonY, moonRadius * 2.8f, moonHalo)

            // Croissant de lune Wal-Asr
            val moonPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#F1F5F9")
            }
            val moonPath = Path().apply {
                addCircle(moonX, moonY, moonRadius, Path.Direction.CW)
            }
            val shadowPath = Path().apply {
                addCircle(moonX + moonRadius * 0.55f, moonY - moonRadius * 0.2f, moonRadius * 0.95f, Path.Direction.CW)
            }
            moonPath.op(shadowPath, Path.Op.DIFFERENCE)
            canvas.drawPath(moonPath, moonPaint)
        }

        // 4. Teinte des Dunes selon l'heure
        val duneBackDay = Color.parseColor("#EEBE8B")
        val duneBackDusk = Color.parseColor("#B45309")
        val duneBackNight = Color.parseColor("#15232A")

        val duneMidDay = Color.parseColor("#B9864F")
        val duneMidDusk = Color.parseColor("#78350F")
        val duneMidNight = Color.parseColor("#0E171C")

        val duneFrontDay = Color.parseColor("#8C532B")
        val duneFrontDusk = Color.parseColor("#451A03")
        val duneFrontNight = Color.parseColor("#070B0E")

        val (backDuneColor, midDuneColor, frontDuneColor) = when {
            sunAlt >= 10f -> Triple(duneBackDay, duneMidDay, duneFrontDay)
            sunAlt in -6f..10f -> {
                val t = (10f - sunAlt) / 16f
                Triple(
                    lerpColor(duneBackDay, duneBackDusk, t),
                    lerpColor(duneMidDay, duneMidDusk, t),
                    lerpColor(duneFrontDay, duneFrontDusk, t)
                )
            }
            else -> {
                val t = ((-6f - sunAlt) / 12f).coerceIn(0f, 1f)
                Triple(
                    lerpColor(duneBackDusk, duneBackNight, t),
                    lerpColor(duneMidDusk, duneMidNight, t),
                    lerpColor(duneFrontDusk, duneFrontNight, t)
                )
            }
        }

        // 5. Dune arrière (collines douces distantes)
        val backDunePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = backDuneColor
        }
        val backDunePath = Path().apply {
            moveTo(0f, h * 0.62f)
            cubicTo(w * 0.25f, h * 0.52f, w * 0.55f, h * 0.68f, w * 0.78f, h * 0.58f)
            cubicTo(w * 0.90f, h * 0.52f, w * 0.98f, h * 0.55f, w, h * 0.54f)
            lineTo(w, h)
            lineTo(0f, h)
            close()
        }
        canvas.drawPath(backDunePath, backDunePaint)

        // 6. Silhouette de Mosquée et Minaret au loin (droite)
        val mosquePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = midDuneColor
        }
        val mosqueX = w * 0.68f
        val mosqueBaseY = h * 0.68f

        // Dôme
        val domeRect = RectF(mosqueX - 28f, mosqueBaseY - 38f, mosqueX + 28f, mosqueBaseY)
        canvas.drawArc(domeRect, 180f, 180f, true, mosquePaint)
        // Flèche du dôme
        canvas.drawRect(mosqueX - 1.5f, mosqueBaseY - 48f, mosqueX + 1.5f, mosqueBaseY - 38f, mosquePaint)

        // Minaret gauche
        val minX = mosqueX - 44f
        canvas.drawRect(minX - 5f, mosqueBaseY - 60f, minX + 5f, mosqueBaseY, mosquePaint)
        canvas.drawRect(minX - 7f, mosqueBaseY - 62f, minX + 7f, mosqueBaseY - 60f, mosquePaint)
        val minCap = Path().apply {
            moveTo(minX - 5f, mosqueBaseY - 62f)
            lineTo(minX, mosqueBaseY - 76f)
            lineTo(minX + 5f, mosqueBaseY - 62f)
            close()
        }
        canvas.drawPath(minCap, mosquePaint)

        // 7. Dune intermédiaire (grandes ondulations sahariennes de BANNER_BG1)
        val midDunePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = midDuneColor
        }
        val midDunePath = Path().apply {
            moveTo(0f, h * 0.74f)
            cubicTo(w * 0.20f, h * 0.64f, w * 0.42f, h * 0.78f, w * 0.65f, h * 0.70f)
            cubicTo(w * 0.85f, h * 0.63f, w * 0.95f, h * 0.75f, w, h * 0.72f)
            lineTo(w, h)
            lineTo(0f, h)
            close()
        }
        canvas.drawPath(midDunePath, midDunePaint)

        // 8. Dune avant-plan (plancher de sol minéral)
        val frontDunePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = frontDuneColor
        }
        val frontDunePath = Path().apply {
            moveTo(0f, h * 0.88f)
            cubicTo(w * 0.35f, h * 0.82f, w * 0.70f, h * 0.92f, w, h * 0.86f)
            lineTo(w, h)
            lineTo(0f, h)
            close()
        }
        canvas.drawPath(frontDunePath, frontDunePaint)

        // 9. Scrim protecteur supérieur & inférieur (assure la lisibilité parfaite du texte blanc/crème)
        val scrimPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            shader = LinearGradient(
                0f, 0f, 0f, h,
                intArrayOf(Color.parseColor("#44000000"), Color.TRANSPARENT, Color.parseColor("#66000000")),
                floatArrayOf(0f, 0.35f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawRect(0f, 0f, w, h, scrimPaint)

        // Mettre en cache
        cachedBitmap = bitmap
        lastRenderSlot = timeSlot
        lastRenderWidth = targetWidth
        lastRenderHeight = targetHeight

        return bitmap
    }
}
