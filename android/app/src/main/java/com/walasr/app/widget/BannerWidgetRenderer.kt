package com.walasr.app.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.PaintFlagsDrawFilter
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import android.graphics.Shader
import com.caverock.androidsvg.PreserveAspectRatio
import com.caverock.androidsvg.RenderOptions
import com.caverock.androidsvg.SVG
import org.json.JSONObject
import java.io.InputStreamReader
import java.util.Calendar
import kotlin.math.PI
import kotlin.math.sin

/**
 * BannerWidgetRenderer — Moteur de rendu officiel et fidèle de la Bannière Céleste Wal-Asr.
 * Utilise la véritable illustration vectorielle (BANNER_BG1 / banner_bg1.svg) et AndroidSVG
 * pour un rendu 100% identique au composant DynamicBanner de l'application :
 *  - Ciel astronomique dynamique avec dégradé continu et palette officielle.
 *  - Astres célestes réels (Soleil avec disque doré et Lune selon sa phase).
 *  - Architecture islamique (mosquée, dôme, minaret à rayures, fenêtres illuminées) et dunes officielles de BANNER_BG1.
 *  - Alignement xMidYMax meet avec fond skyTop pour une intégration parfaite.
 */
object BannerWidgetRenderer {

    private val bitmapCache = mutableMapOf<String, Bitmap>()

    // Paliers de ciel officiels selon la hauteur du soleil (SKY_KEYFRAMES de DynamicBanner.tsx)
    private data class SkyStep(val alt: Float, val top: String, val mid: String, val bot: String, val star: Float)

    private val SKY_STEPS = arrayOf(
        SkyStep(50f, "#0d47a1", "#1976d2", "#90caf9", 0.0f),
        SkyStep(20f, "#1565c0", "#2196f3", "#b3e5fc", 0.0f),
        SkyStep(6f,  "#1a4f8c", "#4a97d0", "#fce4a0", 0.0f),
        SkyStep(1f,  "#0f2044", "#c0561a", "#ff8c00", 0.04f),
        SkyStep(0f,  "#0c1a3a", "#8b2e0a", "#e85c0a", 0.1f),
        SkyStep(-3f, "#090f2a", "#5a2050", "#c04028", 0.2f),
        SkyStep(-6f, "#060a20", "#2a1a48", "#6a2030", 0.35f),
        SkyStep(-12f, "#05091a", "#0a1428", "#111d38", 0.8f),
        SkyStep(-18f, "#0B131E", "#0B131E", "#0B131E", 1.0f)
    )

    // Palette paysage officielle (LANDSCAPE de DynamicBanner.tsx)
    private val LANDSCAPE = arrayOf(
        Pair("#fbd7b2", "#0B131E"),
        Pair("#eebe8b", "#132132"),
        Pair("#b9864f", "#1A2D42"),
        Pair("#ad6e2e", "#0E1825"),
        Pair("#a36325", "#080E17")
    )

    // Palette accents officiels (ACCENTS de DynamicBanner.tsx)
    private val ACCENTS = arrayOf(
        Pair("#088575", "#0D4F49"), // minaret / dôme vert
        Pair("#098375", "#0B4A45"),
        Pair("#045963", "#0B2F38"), // portes
        Pair("#026666", "#0A3A3A"),
        Pair("#004649", "#03282B"), // toits et rayures
        Pair("#cae3e1", "#26414A"), // bande claire du minaret
        Pair("#ffcf00", "#FBBF24"), // lune
        Pair("#fdb63d", "#A77A24"), // or des bâtiments
        Pair("#f5aa2e", "#8A5A14"),
        Pair("#ffbf00", "#F59E0B")
    )

    private val DARK_POINTS = arrayOf(
        Pair(6f, 0.0f),
        Pair(0f, 0.3f),
        Pair(-6f, 0.65f),
        Pair(-12f, 0.9f),
        Pair(-18f, 1.0f)
    )

    private fun lerp(a: Float, b: Float, t: Float): Float = a + (b - a) * t

    private fun parseHex(hex: String): IntArray {
        val h = hex.replace("#", "")
        return intArrayOf(
            h.substring(0, 2).toInt(16),
            h.substring(2, 4).toInt(16),
            h.substring(4, 6).toInt(16)
        )
    }

    private fun toHex(c: IntArray): String {
        return "#" + c.joinToString("") { it.coerceIn(0, 255).toString(16).padStart(2, '0') }
    }

    private fun lerpHex(a: String, b: String, t: Float): String {
        val pa = parseHex(a)
        val pb = parseHex(b)
        val clampedT = t.coerceIn(0f, 1f)
        val res = IntArray(3) { i ->
            (pa[i] + (pb[i] - pa[i]) * clampedT).toInt()
        }
        return toHex(res)
    }

    private fun getDarkMix(alt: Float): Float {
        val p = DARK_POINTS
        if (alt >= p.first().first) return p.first().second
        if (alt <= p.last().first) return p.last().second
        for (i in 0 until p.size - 1) {
            val (a1, v1) = p[i]
            val (a2, v2) = p[i + 1]
            if (alt <= a1 && alt >= a2) {
                return lerp(v1, v2, (a1 - alt) / (a1 - a2))
            }
        }
        return 1.0f
    }

    private fun getSkyPalette(alt: Float): Triple<String, String, String> {
        val kf = SKY_STEPS
        if (alt >= kf.first().alt) {
            val s = kf.first()
            return Triple(s.top, s.mid, s.bot)
        }
        if (alt <= kf.last().alt) {
            val s = kf.last()
            return Triple(s.top, s.mid, s.bot)
        }
        for (i in 0 until kf.size - 1) {
            val hi = kf[i]
            val lo = kf[i + 1]
            if (alt <= hi.alt && alt >= lo.alt) {
                val t = (hi.alt - alt) / (hi.alt - lo.alt)
                return Triple(
                    lerpHex(hi.top, lo.top, t),
                    lerpHex(hi.mid, lo.mid, t),
                    lerpHex(hi.bot, lo.bot, t)
                )
            }
        }
        val s = kf.last()
        return Triple(s.top, s.mid, s.bot)
    }

    /**
     * Lit banner_bg1.svg depuis les assets Android.
     */
    private fun loadBaseSvg(context: Context): String {
        return try {
            context.assets.open("banner_bg1.svg").use { stream ->
                InputStreamReader(stream, Charsets.UTF_8).readText()
            }
        } catch (e: Exception) {
            e.printStackTrace()
            ""
        }
    }

    /**
     * Moteur de recoloration vectorielle Kotlin, miroir exact de recolor() dans DynamicBanner.tsx
     */
    fun recolorBaseSvg(
        baseSvg: String,
        sunAlt: Float,
        astronomyJson: JSONObject? = null
    ): Pair<String, String> {
        val (skyTop, skyMid, skyBot) = getSkyPalette(sunAlt)
        val darkMix = getDarkMix(sunAlt)

        // 1. Corps célestes (Soleil / Lune)
        val bodiesSvg = buildBodiesSvg(sunAlt, astronomyJson)

        // 2. Dégradé de ciel
        val skyGradient = """
            <defs><linearGradient id="wa-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="$skyTop"/>
            <stop offset="0.5" stop-color="$skyMid"/>
            <stop offset="0.78" stop-color="$skyBot"/>
            <stop offset="1" stop-color="$skyBot"/>
            </linearGradient></defs>
            <rect x="0" y="0" width="1470" height="500" fill="url(#wa-sky)"/>
            $bodiesSvg
        """.trimIndent()

        val skyRectRegex = Regex("""<rect\b(?=[^>]*\bwidth="1470")(?=[^>]*\bheight="500")(?=[^>]*fill="#fbd7b2")[^>]*/>""", RegexOption.IGNORE_CASE)
        var out = baseSvg
            .replace(Regex("""<clipPath\b[^>]*>[\s\S]*?<\/clipPath>""", RegexOption.IGNORE_CASE), "")
            .replace(Regex("""\s*clip-path="[^"]*"""", RegexOption.IGNORE_CASE), "")
            .replace(skyRectRegex, skyGradient)

        // 3. Collines abaissées (règle officielle de DynamicBanner.tsx : matrix 0.62 -> 0.45)
        out = out.replace(
            """transform="matrix(1, 0, 0, 0.62, 0, 142.5)"""",
            """transform="matrix(1, 0, 0, 0.45, 0, 223.2)""""
        )

        // 4. Teintes paysages & architecture selon le darkMix
        val colorMap = mutableMapOf<String, String>()
        for ((day, night) in LANDSCAPE) {
            colorMap[day.lowercase()] = lerpHex(day, night, darkMix)
        }
        for ((day, night) in ACCENTS) {
            colorMap[day.lowercase()] = lerpHex(day, night, darkMix)
        }

        // Murs blancs de la mosquée
        val wallColor = lerpHex("#ffffff", "#4a5d75", darkMix)
        val wallRectRegex = Regex("""<rect\b[^>]*fill="#fff"[^>]*/>""")
        out = out.replace(wallRectRegex) { it.value.replace("""fill="#fff"""", """fill="$wallColor"""") }
        val wallPathRegex = Regex("""<path\b[^>]*fill="#fff"[^>]*/>""")
        out = out.replace(wallPathRegex) { it.value.replace("""fill="#fff"""", """fill="$wallColor"""") }

        val colorPattern = Regex("""#(?:fbd7b2|eebe8b|b9864f|ad6e2e|a36325|088575|098375|045963|026666|ffcf00|fdb63d|f5aa2e|ffbf00|004649|cae3e1)\b""", RegexOption.IGNORE_CASE)
        out = out.replace(colorPattern) { match ->
            colorMap[match.value.lowercase()] ?: match.value
        }

        return Pair(out, skyTop)
    }

    private fun buildBodiesSvg(sunAlt: Float, astronomyJson: JSONObject?): String {
        val sb = StringBuilder()
        if (astronomyJson != null) {
            val sunX = (astronomyJson.optDouble("sunNormalizedX", 0.70) * 1470.0).toFloat()
            val sunY = (astronomyJson.optDouble("sunNormalizedY", 0.40) * 500.0).toFloat()
            val moonAlt = astronomyJson.optDouble("moonAlt", -30.0).toFloat()
            val moonX = (astronomyJson.optDouble("moonNormalizedX", 0.22) * 1470.0).toFloat()
            val moonY = (astronomyJson.optDouble("moonNormalizedY", 0.28) * 500.0).toFloat()
            val moonFraction = astronomyJson.optDouble("moonFraction", 0.5).toFloat()
            val moonRotationDeg = astronomyJson.optDouble("moonRotationDeg", 0.0).toFloat()

            // Soleil
            if (sunAlt >= -6f) {
                sb.append("""<g id="wa-sun" transform="translate($sunX, $sunY) scale(1.105, 1.0)">""")
                sb.append("""<circle cx="0" cy="0" r="48" fill="#FFF9C4" opacity="0.30"/>""")
                sb.append("""<circle cx="0" cy="0" r="30" fill="#FFF59D" opacity="0.55"/>""")
                sb.append("""<circle cx="0" cy="0" r="18" fill="#FFFFFF"/>""")
                sb.append("""</g>""")
            }

            // Lune
            if (moonAlt >= -1.0f && !(sunAlt > 2f && moonAlt < 2f)) {
                sb.append("""<g transform="translate($moonX, $moonY) rotate($moonRotationDeg)">""")
                sb.append("""<circle cx="0" cy="0" r="28" fill="#86C3DB" opacity="0.18"/>""")
                sb.append("""<circle cx="0" cy="0" r="18" fill="#F8FAFC"/>""")
                // Ombre de phase
                if (moonFraction < 0.92f) {
                    val shadowOffset = (18f * (1f - moonFraction * 1.5f)).coerceIn(-14f, 14f)
                    sb.append("""<circle cx="$shadowOffset" cy="0" r="16.5" fill="#0B131E" opacity="0.88"/>""")
                }
                sb.append("""</g>""")
            }
        } else {
            // Repli standard si aucune télémétrie n'est fournie
            if (sunAlt >= -6f) {
                sb.append("""<g id="wa-sun" transform="translate(1020, 180) scale(1.105, 1.0)">""")
                sb.append("""<circle cx="0" cy="0" r="48" fill="#FFF9C4" opacity="0.30"/>""")
                sb.append("""<circle cx="0" cy="0" r="30" fill="#FFF59D" opacity="0.55"/>""")
                sb.append("""<circle cx="0" cy="0" r="18" fill="#FFFFFF"/>""")
                sb.append("""</g>""")
            }
        }
        return sb.toString()
    }

    /**
     * Ajuste le ratio d'aspect du composant Soleil spécifiquement pour les widgets Android.
     * Compense la compression horizontale introduite par fitXY dans le RemoteViews ImageView,
     * garantissant ainsi un disque solaire et un halo parfaitement circulaires (1:1) à l'écran.
     * N'affecte aucunement la bannière de l'application.
     */
    fun adjustSunRatioForWidget(svgText: String, ratio: Float = 1.105f): String {
        if (svgText.isEmpty() || !svgText.contains("wa-sun")) return svgText

        val pattern = Regex("""<g\b([^>]*\bid=["']wa-sun["'][^>]*)>(.*?)</g>""", RegexOption.DOT_MATCHES_ALL)
        val match = pattern.find(svgText) ?: return svgText

        val attrs = match.groupValues[1]
        val inner = match.groupValues[2]

        if (attrs.contains("scale(")) return svgText

        val cxRegex = Regex("""cx=["']?([0-9.]+)["']?""")
        val cyRegex = Regex("""cy=["']?([0-9.]+)["']?""")
        val cx = cxRegex.find(inner)?.groupValues?.get(1)?.toFloatOrNull() ?: 0f
        val cy = cyRegex.find(inner)?.groupValues?.get(1)?.toFloatOrNull() ?: 0f

        val transformStr = if (cx == 0f && cy == 0f) {
            "scale(${ratio}, 1.0)"
        } else {
            "translate(${cx}, ${cy}) scale(${ratio}, 1.0) translate(-${cx}, -${cy})"
        }

        val newAttrs = if (attrs.contains("transform=")) {
            attrs.replace(Regex("""transform=(["'])(.*?)\1""")) { m ->
                "transform=${m.groupValues[1]}${m.groupValues[2]} $transformStr${m.groupValues[1]}"
            }
        } else {
            "$attrs transform=\"$transformStr\""
        }

        val newGroup = "<g $newAttrs>$inner</g>"
        return svgText.substring(0, match.range.first) + newGroup + svgText.substring(match.range.last + 1)
    }

    private fun adjustSkyBodiesProjection(svgText: String, targetViewBoxY: Int): String {
        val pattern = Regex(
            """<g\b(?=[^>]*\bid="wa-sky-bodies")(?=[^>]*\bdata-y-top="([-0-9.]+)")[^>]*>"""
        )
        return pattern.replace(svgText) { match ->
            val sourceTop = match.groupValues[1].toDoubleOrNull()
            if (sourceTop == null || 375.15 - sourceTop == 0.0) return@replace match.value

            val targetTop = targetViewBoxY + 44.0
            val scaleY = (375.15 - targetTop) / (375.15 - sourceTop)
            if (!scaleY.isFinite() || scaleY <= 0.0) return@replace match.value

            val translateY = 375.15 * (1.0 - scaleY)
            """${match.value.dropLast(1)} transform="translate(0 ${"%.3f".format(java.util.Locale.US, translateY)}) scale(1 ${"%.6f".format(java.util.Locale.US, scaleY)})">"""
        }
    }

    /**
     * Point d'entrée principal : génère le Bitmap haute fidélité pour le widget RemoteViews.
     */
    fun renderBannerBitmap(
        context: Context,
        targetWidth: Int = 1200,
        targetHeight: Int = 480,
        sunAlt: Float = 25f,
        isNight: Boolean = false,
        astronomyJson: JSONObject? = null,
        json: JSONObject? = null
    ): Bitmap {
        val nowSlot = System.currentTimeMillis() / (5 * 60_000L) // Cache 5 minutes
        val payloadIsNight = json?.optBoolean("bannerIsNight", false) ?: false
        val svgXmlFromPayload = if (json != null && json.has("bannerSvgXml") && !json.isNull("bannerSvgXml")) {
            val s = json.optString("bannerSvgXml")
            if (s.isNotEmpty() && payloadIsNight == isNight) s else null
        } else {
            null
        }

        // Résolution Ultra-HD / Retina (minimum 1200x461) pour garantir une netteté vectorielle absolue sans aliasing
        val renderW = Math.max(targetWidth, 1200)
        val bannerRatio = if (targetHeight > 0) targetWidth.toFloat() / targetHeight.toFloat() else 2.50f
        val renderH = Math.max(targetHeight, (renderW / bannerRatio).toInt())

        val currentHash = (svgXmlFromPayload?.hashCode() ?: 0) * 31 + (sunAlt.toInt() * 31 + if (isNight) 1 else 0)

        val cacheKey = "${renderW}x${renderH}-$nowSlot-$currentHash"
        bitmapCache[cacheKey]?.let { cached ->
            if (!cached.isRecycled) return cached
        }

        val (rawSvgToRender, skyTopHex) = if (!svgXmlFromPayload.isNullOrEmpty()) {
            val payloadSkyTop = json?.optString("bannerSkyTop")
            val resolvedSkyTop = if (!payloadSkyTop.isNullOrEmpty()) payloadSkyTop else getSkyPalette(sunAlt).first
            Pair(svgXmlFromPayload, resolvedSkyTop)
        } else {
            val baseSvg = loadBaseSvg(context)
            if (baseSvg.isNotEmpty()) {
                recolorBaseSvg(baseSvg, sunAlt, astronomyJson)
            } else {
                Pair("", "#0B131E")
            }
        }

        // Alignement géométrique strict : ratio exact du conteneur widget
        val widgetRatio = renderW.toFloat() / renderH.toFloat()
        val vh = Math.round(1470f / widgetRatio)
        val vy = 500 - vh

        // Adapter dynamiquement le viewBox et le rectangle de ciel pour couvrir 100% de la surface du widget sans interstice
        var processedSvg = adjustSunRatioForWidget(rawSvgToRender, 1.105f)
        if (processedSvg.isNotEmpty()) {
            processedSvg = processedSvg.replace(Regex("""viewBox="[^"]*""""), """viewBox="0 $vy 1470 $vh"""")
            processedSvg = processedSvg.replace(Regex("""<rect\b(?=[^>]*\bfill="url\(#wa-sky\)"[^>]*)[^>]*\/>""")) {
                """<rect x="0" y="${vy - 30}" width="1470" height="${vh + 60}" fill="url(#wa-sky)"/>"""
            }
            // Couvre l'espace zénithal supérieur du pont nuageux jusqu'au haut réel du widget sans interstice
            processedSvg = processedSvg.replace(Regex("""M-50,-?\d+\s+L\s*1520,-?\d+""")) {
                """M-50,${vy - 30} L 1520,${vy - 30}"""
            }
            processedSvg = adjustSkyBodiesProjection(processedSvg, vy)
        }

        val bitmap = Bitmap.createBitmap(renderW, renderH, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        canvas.drawFilter = PaintFlagsDrawFilter(0, Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

        // 1. Remplissage avec skyTop (miroir exact de styles.container background dans DynamicBanner.tsx)
        try {
            canvas.drawColor(Color.parseColor(skyTopHex))
        } catch (_: Exception) {
            canvas.drawColor(if (isNight) Color.parseColor("#0B131E") else Color.parseColor("#1565C0"))
        }

        // 2. Rendu vectoriel du SVG via AndroidSVG (xMidYMax meet pour conserver le champ de vision panoramique complet de l'app)
        if (processedSvg.isNotEmpty()) {
            try {
                val svg = SVG.getFromString(processedSvg)
                val renderOptions = RenderOptions.create()
                    .viewPort(0f, 0f, renderW.toFloat(), renderH.toFloat())
                    .preserveAspectRatio(PreserveAspectRatio.of("xMidYMax meet"))
                svg.renderToCanvas(canvas, renderOptions)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }

        // 3. Scrim subtil protecteur au bas de la bannière (lisibilité de la météo sans altérer le ciel supérieur)
        val scrimPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply {
            shader = LinearGradient(
                0f, renderH.toFloat() * 0.60f, 0f, renderH.toFloat(),
                intArrayOf(Color.TRANSPARENT, Color.parseColor("#38000000")),
                floatArrayOf(0f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawRect(0f, renderH.toFloat() * 0.60f, renderW.toFloat(), renderH.toFloat(), scrimPaint)

        // 4. Coins arrondis officiels Wal-Asr (16dp proportionnel à la largeur 328dp) avec découpe antialiasée
        val cornerRadius = renderW * (16f / 328f)

        val roundedBitmap = Bitmap.createBitmap(renderW, renderH, Bitmap.Config.ARGB_8888)
        val roundCanvas = Canvas(roundedBitmap)
        roundCanvas.drawFilter = PaintFlagsDrawFilter(0, Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

        val maskPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply {
            isFilterBitmap = true
            isDither = true
            color = Color.BLACK
        }
        val rect = RectF(0f, 0f, renderW.toFloat(), renderH.toFloat())
        roundCanvas.drawRoundRect(rect, cornerRadius, cornerRadius, maskPaint)

        maskPaint.xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_IN)
        roundCanvas.drawBitmap(bitmap, 0f, 0f, maskPaint)
        bitmap.recycle()

        // Mise en cache (nettoyage si la taille dépasse 6 bitmaps)
        if (bitmapCache.size > 6) {
            bitmapCache.values.forEach { if (!it.isRecycled) it.recycle() }
            bitmapCache.clear()
        }
        bitmapCache[cacheKey] = roundedBitmap

        return roundedBitmap
    }

    /**
     * Estimation continue de la hauteur du soleil selon les prières si la géolocalisation manque.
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
            currentMinutes in sunriseMin..maghribMin -> {
                val daySpan = maghribMin - sunriseMin
                val progress = (currentMinutes - sunriseMin).toFloat() / daySpan.coerceAtLeast(1)
                (55f * sin(progress * PI)).toFloat().coerceAtLeast(1f)
            }
            currentMinutes in fajrMin until sunriseMin -> {
                val twilightSpan = sunriseMin - fajrMin
                val progress = (currentMinutes - fajrMin).toFloat() / twilightSpan.coerceAtLeast(1)
                -12f + (13f * progress)
            }
            currentMinutes in maghribMin..ishaMin -> {
                val duskSpan = ishaMin - maghribMin
                val progress = (currentMinutes - maghribMin).toFloat() / duskSpan.coerceAtLeast(1)
                0f - (15f * progress)
            }
            else -> -25f
        }
    }
}
