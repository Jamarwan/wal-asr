package com.walasr.app.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import androidx.core.content.res.ResourcesCompat
import com.walasr.app.R

/**
 * WidgetTypographyRenderer — Moteur de rendu typographique natif Wal-Asr.
 * 
 * Contourne la limitation historique d'Android RemoteViews (le Launcher système
 * refuse de charger les polices personnalisées @font/... pour les TextView et bascule
 * silencieusement sur Roboto/MiSans).
 * 
 * Dessine directement le texte sur un Bitmap antialiasé ultra-net avec les véritables
 * fichiers TrueType officiels :
 *  - Outfit 900 Black (chiffres d'impact, température, quantième hégirien, heure majeure)
 *  - Outfit 700 Bold (noms de prière, titres de cartes, badges)
 *  - Outfit 600 SemiBold (sous-titres, pourcentages)
 *  - Outfit 500 Medium (labels, dates, compteurs)
 *  - Outfit 400 Regular (descriptions, traductions)
 *  - KFGQPCHafs (calligraphie coranique officielle de Médine)
 */
object WidgetTypographyRenderer {

    private var outfitBlack: Typeface? = null
    private var outfitBold: Typeface? = null
    private var outfitSemiBold: Typeface? = null
    private var outfitMedium: Typeface? = null
    private var outfitRegular: Typeface? = null
    private var kfgqpcHafs: Typeface? = null

    fun getOutfitBlack(context: Context): Typeface {
        if (outfitBlack == null) {
            outfitBlack = loadFont(context, R.font.outfit_black, "fonts/Outfit-Black.ttf")
        }
        return outfitBlack ?: Typeface.DEFAULT_BOLD
    }

    fun getOutfitBold(context: Context): Typeface {
        if (outfitBold == null) {
            outfitBold = loadFont(context, R.font.outfit_bold, "fonts/Outfit-Bold.ttf")
        }
        return outfitBold ?: Typeface.DEFAULT_BOLD
    }

    fun getOutfitSemiBold(context: Context): Typeface {
        if (outfitSemiBold == null) {
            outfitSemiBold = loadFont(context, R.font.outfit_semibold, "fonts/Outfit-SemiBold.ttf")
        }
        return outfitSemiBold ?: Typeface.DEFAULT
    }

    fun getOutfitMedium(context: Context): Typeface {
        if (outfitMedium == null) {
            outfitMedium = loadFont(context, R.font.outfit_medium, "fonts/Outfit-Medium.ttf")
        }
        return outfitMedium ?: Typeface.DEFAULT
    }

    fun getOutfitRegular(context: Context): Typeface {
        if (outfitRegular == null) {
            outfitRegular = loadFont(context, R.font.outfit_regular, "fonts/Outfit-Regular.ttf")
        }
        return outfitRegular ?: Typeface.DEFAULT
    }

    fun getKfgqpc(context: Context): Typeface {
        if (kfgqpcHafs == null) {
            kfgqpcHafs = loadFont(context, R.font.kfgqpchafs, "fonts/KFGQPCHafs.ttf")
        }
        return kfgqpcHafs ?: Typeface.DEFAULT
    }

    private fun loadFont(context: Context, resId: Int, assetPath: String): Typeface? {
        return try {
            ResourcesCompat.getFont(context, resId) ?: Typeface.createFromAsset(context.assets, assetPath)
        } catch (_: Exception) {
            try {
                Typeface.createFromAsset(context.assets, assetPath)
            } catch (_: Exception) {
                null
            }
        }
    }

    /**
     * Rendu textuel antialiasé ultra-net vers Bitmap pour injection dans RemoteViews (ImageView).
     *
     * @param context Contexte Android de l'application
     * @param text Chaîne de texte à afficher
     * @param textSizeSp Taille en SP
     * @param textColor Couleur ARGB (ex: Color.WHITE ou 0xFFF2E7D2.toInt())
     * @param typeface Police officielle Wal-Asr (Outfit ou KFGQPCHafs)
     * @param letterSpacing Espacement inter-lettres
     * @param align Alignement (LEFT, CENTER, RIGHT)
     */
    fun createTextBitmap(
        context: Context,
        text: String,
        textSizeSp: Float,
        textColor: Int,
        typeface: Typeface,
        letterSpacing: Float = 0f,
        align: Paint.Align = Paint.Align.LEFT,
        withShadow: Boolean = false
    ): Bitmap {
        if (text.isBlank()) {
            val emptyBmp = Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888)
            emptyBmp.eraseColor(Color.TRANSPARENT)
            return emptyBmp
        }

        val density = context.resources.displayMetrics.density
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.typeface = typeface
            this.textSize = textSizeSp * density
            this.color = textColor
            this.isSubpixelText = true
            this.textAlign = align
            if (letterSpacing != 0f) this.letterSpacing = letterSpacing
            if (withShadow) {
                this.setShadowLayer(3.5f * density, 0f, 1.2f * density, Color.parseColor("#C0000000"))
            }
        }

        val textWidth = paint.measureText(text)
        val fontMetrics = paint.fontMetrics
        val textHeight = fontMetrics.bottom - fontMetrics.top

        // Insets de sécurité pour éviter toute troncature de glyphes ou diacritiques
        val padH = if (withShadow) (5f * density).toInt() else (2f * density).toInt()
        val padV = if (withShadow) (4f * density).toInt() else (1f * density).toInt()
        val width = Math.max(1, (textWidth + padH * 2).toInt())
        val height = Math.max(1, (textHeight + padV * 2).toInt())

        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)

        val x = when (align) {
            Paint.Align.LEFT -> padH.toFloat()
            Paint.Align.CENTER -> width / 2f
            Paint.Align.RIGHT -> width.toFloat() - padH
        }
        val y = -fontMetrics.top + padV

        canvas.drawText(text, x, y, paint)
        return bitmap
    }

    /**
     * Rendu unifié du bloc météo (Condition, Ressenti, Min/Max) dans un seul Bitmap
     * pour garantir des interlignes typographiques serrés, harmonieux et lisibles sans dispersion.
     */
    fun createWeatherBlockBitmap(
        context: Context,
        condition: String,
        feelsLike: String,
        minMax: String,
        feelsLikeColor: Int,
        minMaxColor: Int
    ): Bitmap {
        val density = context.resources.displayMetrics.density
        val shadowColor = Color.parseColor("#B0000000")
        val shadowRadius = 3.0f * density
        val shadowDy = 1.0f * density

        val paintCond = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = getOutfitBold(context)
            textSize = 11.5f * density
            color = Color.WHITE
            isSubpixelText = true
            setShadowLayer(shadowRadius, 0f, shadowDy, shadowColor)
        }

        val paintFeels = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = getOutfitMedium(context)
            textSize = 9.5f * density
            color = feelsLikeColor
            isSubpixelText = true
            setShadowLayer(shadowRadius, 0f, shadowDy, shadowColor)
        }

        val paintMinMax = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = getOutfitMedium(context)
            textSize = 9.5f * density
            color = minMaxColor
            isSubpixelText = true
            setShadowLayer(shadowRadius, 0f, shadowDy, shadowColor)
        }

        val lines = mutableListOf<Pair<String, Paint>>()
        if (condition.isNotEmpty()) lines.add(Pair(condition, paintCond))
        if (feelsLike.isNotEmpty()) lines.add(Pair(feelsLike, paintFeels))
        if (minMax.isNotEmpty()) lines.add(Pair(minMax, paintMinMax))

        if (lines.isEmpty()) {
            val emptyBmp = Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888)
            emptyBmp.eraseColor(Color.TRANSPARENT)
            return emptyBmp
        }

        val padH = (3.5f * density).toInt()
        val padTop = (2f * density).toInt()
        val padBottom = (2.5f * density).toInt()

        var maxTextWidth = 0f
        for ((text, paint) in lines) {
            val w = paint.measureText(text)
            if (w > maxTextWidth) maxTextWidth = w
        }
        val totalWidth = Math.max(1, (maxTextWidth + padH * 2).toInt())

        val yPositions = FloatArray(lines.size)
        // Positionnement baseline initial serré tenant compte de l'ascent et des diacritiques
        var curY = padTop - lines[0].second.fontMetrics.ascent + (1.0f * density)
        yPositions[0] = curY

        for (i in 1 until lines.size) {
            val step = 11.5f * density
            curY += step
            yPositions[i] = curY
        }

        val lastFm = lines.last().second.fontMetrics
        val totalHeight = Math.max(1, (curY + lastFm.descent + padBottom).toInt())

        val bitmap = Bitmap.createBitmap(totalWidth, totalHeight, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)

        for (i in lines.indices) {
            val (text, paint) = lines[i]
            canvas.drawText(text, padH.toFloat(), yPositions[i], paint)
        }

        return bitmap
    }

    /**
     * Rendu textuel multiligne (ex: versets coraniques et traductions) via StaticLayout.
     */
    fun createMultilineTextBitmap(
        context: Context,
        text: String,
        textSizeSp: Float,
        textColor: Int,
        typeface: Typeface,
        maxWidthPx: Int,
        align: android.text.Layout.Alignment = android.text.Layout.Alignment.ALIGN_CENTER,
        lineSpacingMult: Float = 1.15f
    ): Bitmap {
        if (text.isBlank() || maxWidthPx <= 0) {
            val emptyBmp = Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888)
            emptyBmp.eraseColor(Color.TRANSPARENT)
            return emptyBmp
        }

        val density = context.resources.displayMetrics.density
        val textPaint = android.text.TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            this.typeface = typeface
            this.textSize = textSizeSp * density
            this.color = textColor
            this.isSubpixelText = true
        }

        val staticLayout = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
            android.text.StaticLayout.Builder.obtain(text, 0, text.length, textPaint, maxWidthPx)
                .setAlignment(align)
                .setLineSpacing(0f, lineSpacingMult)
                .setIncludePad(false)
                .build()
        } else {
            @Suppress("DEPRECATION")
            android.text.StaticLayout(text, textPaint, maxWidthPx, align, lineSpacingMult, 0f, false)
        }

        val padH = (3f * density).toInt()
        val padV = (2f * density).toInt()
        val width = Math.max(1, staticLayout.width + padH * 2)
        val height = Math.max(1, staticLayout.height + padV * 2)

        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        canvas.translate(padH.toFloat(), padV.toFloat())
        staticLayout.draw(canvas)
        return bitmap
    }

    /**
     * Convertit tous les chiffres ASCII 0-9 en chiffres arabo-orientaux ٠-٩ et % en ٪.
     */
    fun toArabicDigits(str: String?): String {
        if (str == null) return ""
        val sb = java.lang.StringBuilder(str.length)
        for (ch in str) {
            when (ch) {
                '0' -> sb.append('٠')
                '1' -> sb.append('١')
                '2' -> sb.append('٢')
                '3' -> sb.append('٣')
                '4' -> sb.append('٤')
                '5' -> sb.append('٥')
                '6' -> sb.append('٦')
                '7' -> sb.append('٧')
                '8' -> sb.append('٨')
                '9' -> sb.append('٩')
                '%' -> sb.append('٪')
                else -> sb.append(ch)
            }
        }
        return sb.toString()
    }

    /**
     * Convertit les chiffres arabo-orientaux ٠-٩ en chiffres ASCII 0-9.
     * Indispensable avant tout parsing mathématique (parseTimeToMinutes, toIntOrNull).
     */
    fun toAsciiDigits(str: String?): String {
        if (str == null) return ""
        val sb = java.lang.StringBuilder(str.length)
        for (ch in str) {
            when (ch) {
                '٠', '\u0660' -> sb.append('0')
                '١', '\u0661' -> sb.append('1')
                '٢', '\u0662' -> sb.append('2')
                '٣', '\u0663' -> sb.append('3')
                '٤', '\u0664' -> sb.append('4')
                '٥', '\u0665' -> sb.append('5')
                '٦', '\u0666' -> sb.append('6')
                '٧', '\u0667' -> sb.append('7')
                '٨', '\u0668' -> sb.append('8')
                '٩', '\u0669' -> sb.append('9')
                else -> sb.append(ch)
            }
        }
        return sb.toString()
    }

    fun formatDigitsForLang(text: String?, lang: String?): String {
        if (text == null) return ""
        return if (lang?.lowercase() == "ar") toArabicDigits(text) else text
    }

    fun formatTimeForLang(time: String?, lang: String?): String {
        if (time == null) return ""
        return if (lang?.lowercase() == "ar") toArabicDigits(time) else time
    }

    /**
     * Traduit et localise le nom de la ville en arabe si la langue active est 'ar'.
     */
    fun localizeCity(cityName: String?, lang: String?): String {
        if (cityName.isNullOrBlank()) return if (lang?.lowercase() == "ar") "ولعصر" else "Wal-Asr"
        if (lang?.lowercase() != "ar") return cityName
        val lower = cityName.trim().lowercase()
        return when (lower) {
            "dakar" -> "داكار"
            "touba" -> "طوبى"
            "thiès", "thies" -> "تييس"
            "saint-louis", "saint louis" -> "سان لويس"
            "kaolack" -> "كاولاك"
            "ziguinchor" -> "زيغينشور"
            "mbour" -> "مبور"
            "rufisque" -> "روفيسك"
            "tambacounda" -> "تامباكوندا"
            "kolda" -> "كولدا"
            "louga" -> "لوغا"
            "fatick" -> "فاتيك"
            "kédougou", "kedougou" -> "كيدوغو"
            "matam" -> "ماتام"
            "sédhiou", "sedhiou" -> "سيدهيو"
            "diourbel" -> "ديوربل"
            "tivaouane" -> "تيفاوان"
            "richard-toll", "richard toll" -> "ريشار تول"
            "joal-fadiouth", "joal fadiouth" -> "جوال فاديوث"
            "bambey" -> "بامبي"
            "ponton", "grand yoff", "grandyoff" -> "غراند يوف"
            "paris" -> "باريس"
            "makkah", "mecca" -> "مكة المكرمة"
            "madinah", "medina" -> "المدينة المنورة"
            "al-quds", "jerusalem" -> "القدس الشريف"
            "cairo" -> "القاهرة"
            "casablanca" -> "الدار البيضاء"
            "tunis" -> "تونس"
            "algiers" -> "الجزائر"
            "rabat" -> "الرباط"
            "dubai" -> "دبي"
            "riyadh" -> "الرياض"
            "istanbul" -> "إسطنبول"
            "london" -> "لندن"
            "new york" -> "نيويورك"
            "wal-asr", "walasr" -> "ولعصر"
            else -> cityName
        }
    }
}
