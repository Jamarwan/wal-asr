package com.walasr.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.widget.RemoteViews
import com.walasr.app.MainActivity
import com.walasr.app.R
import org.json.JSONObject

/**
 * PrayerWidgetVerseProvider — Widget Android 100% actif dédié au « Verset du Jour » de Wal-Asr.
 * Réplique fidèle de la carte VerseOfTheDayCard avec calligraphie arabe sacrée KFGQPCHafs,
 * traduction et métadonnées en Outfit, et 3 boutons d'actions interactifs :
 *  1. [ ▶ ] : Lance la récitation audio du verset dans l'application
 *  2. [ 📖 ] : Ouvre le Saint Coran directement sur la sourate et le verset
 *  3. [ ↗ ] : Déclenche le panneau de partage natif Android (WhatsApp, Telegram, etc.)
 */
class PrayerWidgetVerseProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        val density = context.resources.displayMetrics.density
        for (appWidgetId in appWidgetIds) {
            val options = appWidgetManager.getAppWidgetOptions(appWidgetId)
            val minWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 260)
            val targetW = (minWidthDp * density).toInt().coerceIn(360, 1200)
            val views = buildViews(context, targetW)
            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: android.os.Bundle
    ) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions)
        val density = context.resources.displayMetrics.density
        val minWidthDp = newOptions.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 260)
        val targetW = (minWidthDp * density).toInt().coerceIn(360, 1200)
        val views = buildViews(context, targetW)
        appWidgetManager.updateAppWidget(appWidgetId, views)
    }

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        PrayerWidgetSyncManager.register(context)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        PrayerWidgetSyncManager.register(context)
        if (intent.action == ACTION_TOGGLE_LANG) {
            val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            val current = prefs.getBoolean(PREFS_KEY_VERSE_SHOW_ARABIC, false)
            prefs.edit().putBoolean(PREFS_KEY_VERSE_SHOW_ARABIC, !current).apply()
            requestUpdate(context)
            return
        }
        if (intent.action == ACTION_REFRESH ||
            intent.action == ACTION_REFRESH_VERSE ||
            intent.action == PrayerWidgetProvider.ACTION_REFRESH ||
            intent.action == Intent.ACTION_USER_PRESENT ||
            intent.action == Intent.ACTION_BOOT_COMPLETED ||
            intent.action == Intent.ACTION_TIMEZONE_CHANGED ||
            intent.action == Intent.ACTION_TIME_CHANGED ||
            intent.action == Intent.ACTION_DATE_CHANGED
        ) {
            requestUpdate(context)
        }
    }

    companion object {
        const val ACTION_REFRESH_VERSE = "com.walasr.app.widget.ACTION_REFRESH_VERSE"
        const val ACTION_REFRESH = "com.walasr.app.widget.ACTION_REFRESH"
        const val ACTION_TOGGLE_LANG = "com.walasr.app.widget.ACTION_TOGGLE_VERSE_LANG"
        const val PREFS_KEY_VERSE_SHOW_ARABIC = "prayer_widget_verse_show_arabic"

        fun requestUpdate(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val cn = ComponentName(context, PrayerWidgetVerseProvider::class.java)
            val ids = mgr.getAppWidgetIds(cn)
            val density = context.resources.displayMetrics.density
            if (ids.isNotEmpty()) {
                for (id in ids) {
                    val options = mgr.getAppWidgetOptions(id)
                    val minWidthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 260)
                    val targetW = (minWidthDp * density).toInt().coerceIn(360, 1200)
                    val views = buildViews(context, targetW)
                    mgr.updateAppWidget(id, views)
                }
            }
        }

        fun buildViews(context: Context, targetWidth: Int = 600): RemoteViews {
            val views = RemoteViews(context.packageName, R.layout.prayer_widget_verse)
            val prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
            val rawJson = prefs.getString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, null)
            if (PrayerWidgetAvailability.isUnavailable(rawJson)) {
                return PrayerWidgetAvailability.buildViews(context, rawJson)
            }

            var themePref = "auto"
            var opacityVal = 100

            var arabicText = "﴿ فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ ﴾"
            var translationText = "« Souvenez-vous de Moi donc, Je vous récompenserai. Remerciez-Moi et ne soyez pas ingrats envers Moi. »"
            var surahName = "Sourate Al-Baqarah"
            var surahRef = " · 2:152"
            var themeLabel = "Gratitude & Rappel ›"
            var surahNum = 2
            var ayahNum = 152

            var parsedJson: JSONObject? = null
            if (!rawJson.isNullOrEmpty()) {
                try {
                    val json = JSONObject(rawJson)
                    parsedJson = json

                    val widgetSettings = json.optJSONObject("widgetSettings")
                    val configVerse = widgetSettings?.optJSONObject("prayerWidgetVerse")
                    val configMedium = widgetSettings?.optJSONObject("prayerWidget")

                    if (configVerse != null) {
                        themePref = configVerse.optString("theme", "auto")
                        opacityVal = configVerse.optInt("opacity", 100)
                    } else if (configMedium != null) {
                        themePref = configMedium.optString("theme", "auto")
                        opacityVal = configMedium.optInt("opacity", 100)
                    }

                    val language = json.optString("language", "fr").lowercase()

                    // Données spécifiques du verset du jour
                    val vObj = json.optJSONObject("verseOfTheDay")
                    if (vObj != null) {
                        surahNum = vObj.optInt("surahNumber", 2)
                        ayahNum = vObj.optInt("ayahNumber", 152)

                        val rawArabic = vObj.optString("arabic", "").trim()
                        if (rawArabic.isNotEmpty()) {
                            // Authentique format coranique sans risque d'inversion BiDi
                            arabicText = if (rawArabic.startsWith("﴿") || rawArabic.startsWith("«")) rawArabic else "﴿ $rawArabic ﴾"
                        }

                        val rawTranslation = when (language) {
                            "en" -> vObj.optString("translationEn", translationText)
                            "ar" -> "" // En arabe, le verset se suffit à lui-même
                            else -> vObj.optString("translationFr", translationText)
                        }
                        if (rawTranslation.isNotEmpty()) {
                            val clean = rawTranslation.trim().removePrefix("-").trim()
                            translationText = if (clean.startsWith("«")) clean else "« $clean »"
                        } else {
                            translationText = ""
                        }

                        val sRomanized = vObj.optString("surahRomanized", "Al-Baqarah")
                        val sArabic = vObj.optString("surahArabic", "البقرة")

                        val defaultShowArabic = (language == "ar")
                        val showArabic = if (translationText.isEmpty()) true else prefs.getBoolean(PREFS_KEY_VERSE_SHOW_ARABIC, defaultShowArabic)

                        if (showArabic) {
                            surahName = "سورة $sArabic"
                            val numRef = if (language == "ar") {
                                "${WidgetTypographyRenderer.toArabicDigits(surahNum.toString())}:${WidgetTypographyRenderer.toArabicDigits(ayahNum.toString())}"
                            } else {
                                "$surahNum:$ayahNum"
                            }
                            surahRef = " · $numRef"
                            themeLabel = "${vObj.optString("themeAr", "ذكر وشكر")} ‹"
                        } else {
                            surahName = if (language == "en") "Surah $sRomanized" else "Sourate $sRomanized"
                            val numRef = if (language == "ar") {
                                "${WidgetTypographyRenderer.toArabicDigits(surahNum.toString())}:${WidgetTypographyRenderer.toArabicDigits(ayahNum.toString())}"
                            } else {
                                "$surahNum:$ayahNum"
                            }
                            surahRef = " · $numRef"
                            themeLabel = when (language) {
                                "en" -> "${vObj.optString("themeEn", "Gratitude & Remembrance")} ›"
                                else -> "${vObj.optString("themeFr", "Gratitude & Rappel")} ›"
                            }
                        }
                    }
                } catch (e: Exception) {
                    e.printStackTrace()
                }
            }

            // Application du thème et des couleurs
            val goldTheme = parsedJson?.optString("goldTheme", "gold_24k")
            val isBordeaux = goldTheme == "bordeaux"
            val isCafe = goldTheme == "cafe"
            val isDark = PrayerWidgetProvider.resolveIsDark(context, themePref, parsedJson)
            applyTheme(views, isDark, opacityVal, isBordeaux, isCafe)

            val primaryTextColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")
            val secondaryTextColor = if (isDark) Color.parseColor("#C5BEB3") else Color.parseColor("#475569")
            val goldColor = Color.parseColor("#CFAE68")
            val subMutedColor = if (isDark) Color.parseColor("#8E887E") else Color.parseColor("#6B6660")
            val badgeTextColor = Color.parseColor("#F2E7D2")
            // Contraste rehaussé pour une parfaite lisibilité de la traduction
            val translationTextColor = if (isDark) Color.parseColor("#F5EFE6") else Color.parseColor("#1E293B")

            val appLang = parsedJson?.optString("language", "fr")?.lowercase() ?: "fr"
            val defaultShowAr = (appLang == "ar")
            val showAr = if (translationText.isEmpty()) true else prefs.getBoolean(PREFS_KEY_VERSE_SHOW_ARABIC, defaultShowAr)

            val density = context.resources.displayMetrics.density
            val contentWidth = (targetWidth - (36 * density).toInt()).coerceAtLeast(200)

            val badgeText = when (appLang) {
                "ar" -> "✨ آية اليوم"
                "en" -> "✨ VERSE OF THE DAY"
                else -> "✨ VERSET DU JOUR"
            }

            // Injection des textes rendus en Bitmap (KFGQPCHafs & Outfit)
            views.setImageViewBitmap(
                R.id.widget_verse_badge_text,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    badgeText,
                    9.5f,
                    badgeTextColor,
                    WidgetTypographyRenderer.getOutfitBold(context),
                    letterSpacing = if (appLang == "ar") 0f else 0.04f
                )
            )

            views.setImageViewBitmap(
                R.id.widget_verse_theme,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    themeLabel,
                    11f,
                    goldColor,
                    WidgetTypographyRenderer.getOutfitSemiBold(context)
                )
            )

            // Rendu exclusif : Seule la langue active (ou l'arabe) occupe TOUT l'espace disponible
            if (showAr) {
                // Mode Arabe : Toute la hauteur est offerte à la calligraphie officielle KFGQPC Hafs
                val arabicSizeSp = when {
                    arabicText.length <= 60 -> 21.5f
                    arabicText.length <= 110 -> 18.5f
                    else -> 16.5f
                }
                views.setImageViewBitmap(
                    R.id.widget_verse_arabic,
                    WidgetTypographyRenderer.createMultilineTextBitmap(
                        context,
                        arabicText,
                        arabicSizeSp,
                        primaryTextColor,
                        WidgetTypographyRenderer.getKfgqpc(context),
                        contentWidth,
                        lineSpacingMult = 1.25f
                    )
                )
                views.setViewVisibility(R.id.widget_verse_arabic, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_verse_translation, android.view.View.GONE)
            } else {
                // Mode Traduction (Français/Anglais) : Toute la hauteur est offerte à la traduction
                val transSizeSp = when {
                    translationText.length <= 70 -> 17.5f
                    translationText.length <= 140 -> 15.8f
                    else -> 14.2f
                }
                views.setImageViewBitmap(
                    R.id.widget_verse_translation,
                    WidgetTypographyRenderer.createMultilineTextBitmap(
                        context,
                        translationText,
                        transSizeSp,
                        translationTextColor,
                        WidgetTypographyRenderer.getOutfitMedium(context),
                        contentWidth,
                        lineSpacingMult = 1.22f
                    )
                )
                views.setViewVisibility(R.id.widget_verse_translation, android.view.View.VISIBLE)
                views.setViewVisibility(R.id.widget_verse_arabic, android.view.View.GONE)
            }

            // Bouton sélecteur de langue dans la barre d'action du bas [ AR ] / [ FR ]
            if (translationText.isNotEmpty()) {
                val btnText = if (showAr) (if (appLang == "en") "EN" else "FR") else "AR"
                views.setImageViewBitmap(
                    R.id.widget_verse_icon_lang,
                    WidgetTypographyRenderer.createTextBitmap(
                        context,
                        btnText,
                        10.5f,
                        goldColor,
                        WidgetTypographyRenderer.getOutfitBold(context)
                    )
                )
                views.setViewVisibility(R.id.widget_verse_btn_lang, android.view.View.VISIBLE)

                // Clics pour basculer de langue instantanément
                val toggleIntent = Intent(context, PrayerWidgetVerseProvider::class.java).apply {
                    action = ACTION_TOGGLE_LANG
                }
                val pendingToggle = PendingIntent.getBroadcast(
                    context,
                    305,
                    toggleIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                views.setOnClickPendingIntent(R.id.widget_verse_btn_lang, pendingToggle)
                views.setOnClickPendingIntent(R.id.widget_verse_content_container, pendingToggle)
            } else {
                views.setViewVisibility(R.id.widget_verse_btn_lang, android.view.View.GONE)
            }

            views.setImageViewBitmap(
                R.id.widget_verse_surah_name,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    surahName,
                    11.5f,
                    goldColor,
                    WidgetTypographyRenderer.getOutfitBold(context)
                )
            )

            views.setImageViewBitmap(
                R.id.widget_verse_surah_ref,
                WidgetTypographyRenderer.createTextBitmap(
                    context,
                    surahRef,
                    10.5f,
                    subMutedColor,
                    WidgetTypographyRenderer.getOutfitMedium(context)
                )
            )

            // ========================================================
            // INTERACTIONS 100% ACTIVES (« que tout soit actif »)
            // ========================================================

            // 1. Clic sur la carte ou le thème : Ouvre l'app sur le Coran au verset du jour
            val openUri = Uri.parse("walasr://quran?surah=$surahNum&ayah=$ayahNum&action=open")
            val openIntent = Intent(Intent.ACTION_VIEW, openUri, context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingOpen = PendingIntent.getActivity(
                context,
                301,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_verse_shell, pendingOpen)
            views.setOnClickPendingIntent(R.id.widget_verse_theme, pendingOpen)

            // 2. Bouton [ 📖 ] (Lire dans le Saint Coran)
            val readIntent = Intent(Intent.ACTION_VIEW, openUri, context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingRead = PendingIntent.getActivity(
                context,
                302,
                readIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_verse_btn_read, pendingRead)

            // 3. Bouton [ ▶ ] (Écouter le verset du jour)
            val playUri = Uri.parse("walasr://quran?surah=$surahNum&ayah=$ayahNum&action=play")
            val playIntent = Intent(Intent.ACTION_VIEW, playUri, context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingPlay = PendingIntent.getActivity(
                context,
                303,
                playIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_verse_btn_play, pendingPlay)

            // 4. Bouton [ ↗ ] (Partager le verset nativement via le share sheet Android)
            val shareText = buildString {
                append(arabicText)
                if (translationText.isNotEmpty()) {
                    append("\n\n")
                    append(translationText)
                }
                append("\n\n")
                append(surahName)
                append(surahRef)
                append("\n— Wal-Asr")
            }
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_TEXT, shareText)
                putExtra(Intent.EXTRA_SUBJECT, "$surahName$surahRef")
            }
            val chooserIntent = Intent.createChooser(shareIntent, "Partager le verset du jour").apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            val pendingShare = PendingIntent.getActivity(
                context,
                304,
                chooserIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_verse_btn_share, pendingShare)

            return views
        }

        private fun applyTheme(views: RemoteViews, isDark: Boolean, opacityVal: Int, isBordeaux: Boolean = false, isCafe: Boolean = false) {
            val cardRes = if (isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light
            views.setImageViewResource(R.id.widget_verse_card, cardRes)
            val alpha255 = ((opacityVal.coerceIn(20, 100) * 255) / 100)
            views.setInt(R.id.widget_verse_card, "setImageAlpha", alpha255)

            // Pastille Badge en haut à gauche
            val badgeRes = if (isCafe) {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_cafe_light
            } else if (isBordeaux) {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_bordeaux_light
            } else {
                if (isDark) R.drawable.widget_pill_gold_dark else R.drawable.widget_pill_gold_light
            }
            views.setInt(R.id.widget_verse_badge, "setBackgroundResource", badgeRes)

            // Boutons d'action circulaires
            val playBtnRes = if (isDark) {
                R.drawable.widget_btn_circle_emerald_dark
            } else if (isCafe) {
                R.drawable.widget_row_highlight_cafe_light
            } else if (isBordeaux) {
                R.drawable.widget_row_highlight_bordeaux_light
            } else {
                R.drawable.widget_btn_circle_emerald_light
            }
            views.setInt(R.id.widget_verse_btn_play, "setBackgroundResource", playBtnRes)

            val actionBtnRes = if (isDark) R.drawable.widget_btn_circle_cardalt_dark else R.drawable.widget_btn_circle_cardalt_light
            views.setInt(R.id.widget_verse_btn_read, "setBackgroundResource", actionBtnRes)
            views.setInt(R.id.widget_verse_btn_share, "setBackgroundResource", actionBtnRes)
            views.setInt(R.id.widget_verse_btn_lang, "setBackgroundResource", actionBtnRes)

            val dividerColor = if (isDark) Color.parseColor("#2E323B") else Color.parseColor("#EDE8DF")
            val badgeTextColor = Color.parseColor("#F2E7D2")
            val actionIconColor = if (isDark) Color.parseColor("#F2E7D2") else Color.parseColor("#1A1814")

            // Fix critique: ImageView utilise setColorFilter et non setTextColor dans RemoteViews
            views.setInt(R.id.widget_verse_icon_play, "setColorFilter", badgeTextColor)
            views.setInt(R.id.widget_verse_icon_read, "setColorFilter", actionIconColor)
            views.setInt(R.id.widget_verse_icon_share, "setColorFilter", actionIconColor)

            views.setInt(R.id.widget_verse_divider, "setColorFilter", dividerColor)
        }
    }
}
