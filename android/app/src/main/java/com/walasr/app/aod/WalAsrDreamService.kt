package com.walasr.app.aod

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Handler
import android.os.Looper
import android.service.dreams.DreamService
import android.view.View
import android.widget.TextView
import com.walasr.app.R
import com.walasr.app.widget.PrayerWidgetProvider
import com.walasr.app.widget.PrayerWidgetUpdater
import com.walasr.app.widget.WidgetTypographyRenderer
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import kotlin.random.Random

/**
 * WalAsrDreamService — Écran de veille système officiel Android (DreamService).
 *
 * Sélectionnable dans les Paramètres système Android :
 *   Paramètres > Écran > Écran de veille (Screensaver) -> "Wal-Asr Always-On".
 *
 * S'exécute automatiquement lorsque le téléphone est en charge ou sur station d'accueil.
 * Équipé d'un décalage de pixels anti-marquage (Anti-Burn-In) pour les écrans OLED.
 */
class WalAsrDreamService : DreamService() {

    private val handler = Handler(Looper.getMainLooper())
    private var contentView: View? = null

    private val ticker = object : Runnable {
        override fun run() {
            updateDisplay()
            handler.postDelayed(this, 1000L)
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        isInteractive = true
        isFullscreen = true
        // Garde le rétroéclairage lisible (sur LCD comme le Redmi 13C, setScreenBright(false) chute à ~0,3 %)
        setScreenBright(true)
        window?.let { w ->
            val lp = w.attributes
            lp.screenBrightness = 0.18f
            w.attributes = lp
        }

        setContentView(R.layout.dream_always_on_display)
        contentView = findViewById(R.id.dream_content)

        // Un tap sur l'écran quitte l'écran de veille
        findViewById<View>(R.id.dream_root)?.setOnClickListener {
            finish()
        }
    }

    override fun onDreamingStarted() {
        super.onDreamingStarted()
        handler.post(ticker)
    }

    override fun onDreamingStopped() {
        super.onDreamingStopped()
        handler.removeCallbacks(ticker)
    }

    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        handler.removeCallbacks(ticker)
    }

    private fun updateBattery(language: String = "fr") {
        val intent = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED)) ?: return
        val level = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
        val scale = intent.getIntExtra(BatteryManager.EXTRA_SCALE, -1)
        if (level < 0 || scale <= 0) return
        val percent = (level * 100) / scale
        val status = intent.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
        val charging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
            status == BatteryManager.BATTERY_STATUS_FULL
        findViewById<BatteryGaugeView>(R.id.dream_battery_gauge)?.setLevel(percent, charging)
        val batteryText = if (language == "ar") {
            "${WidgetTypographyRenderer.toArabicDigits(percent.toString())} ٪"
        } else {
            "$percent %"
        }
        findViewById<TextView>(R.id.dream_battery)?.text = batteryText
    }

    private fun updateDisplay() {
        val now = Calendar.getInstance()
        val sec = now.get(Calendar.SECOND)

        // Données de prière et préférences depuis SharedPreferences
        val prefs = getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
        val rawJson = prefs.getString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, null)
        val json = rawJson?.let { try { JSONObject(it) } catch (e: Exception) { null } }
        val language = json?.optString("language", "fr") ?: "fr"
        val isRTL = language == "ar"

        // Respect du sens de lecture RTL (de droite à gauche en langue arabe)
        val targetDirection = if (isRTL) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
        findViewById<View>(R.id.dream_root)?.layoutDirection = targetDirection
        findViewById<View>(R.id.dream_content)?.layoutDirection = targetDirection
        findViewById<View>(R.id.dream_next_strip)?.layoutDirection = targetDirection

        // 1. Horloge HH:mm (chiffres arabes en arabe, textDirection LTR pour préserver l'ordre HH:mm)
        val rawTime = SimpleDateFormat("HH:mm", Locale.getDefault()).format(now.time)
        val timeView = findViewById<TextView>(R.id.dream_time_hm)
        timeView?.textDirection = View.TEXT_DIRECTION_LTR
        timeView?.text = if (isRTL) WidgetTypographyRenderer.toArabicDigits(rawTime) else rawTime

        // 2. Anti-Burn-In Pixel Shifting (déplacement de ±8px chaque minute à la seconde 0)
        if (sec == 0 && contentView != null) {
            val offsets = floatArrayOf(-8f, -5f, -2f, 0f, 3f, 6f, 8f)
            contentView?.translationX = offsets[Random.nextInt(offsets.size)]
            contentView?.translationY = offsets[Random.nextInt(offsets.size)]
        }

        // 3. Date Grégorienne (localisée selon la langue choisie dans l'application)
        val gregorianFromPayload = json?.optString("gregorianDate", "")?.takeIf { it.isNotEmpty() }
        val dateStr = gregorianFromPayload ?: run {
            val appLocale = when (language) {
                "ar" -> Locale("ar", "SA")
                "en" -> Locale.ENGLISH
                else -> Locale.FRENCH
            }
            val dateFormat = SimpleDateFormat("EEEE d MMMM yyyy", appLocale)
            val formatted = dateFormat.format(now.time)
            if (isRTL) WidgetTypographyRenderer.toArabicDigits(formatted) else formatted.replaceFirstChar { it.uppercase() }
        }
        findViewById<TextView>(R.id.dream_gregorian)?.text = dateStr

        updateBattery(language)

        if (json != null) {
            try {
                val rawCity = json.optString("cityName", "Wal-Asr")
                val cityName = WidgetTypographyRenderer.localizeCity(rawCity, language)
                val hijriDate = json.optString("hijriDate", "")

                findViewById<TextView>(R.id.dream_location)?.text = cityName
                findViewById<TextView>(R.id.dream_hijri)?.text = hijriDate

                val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)
                val header = dynamicState.activeHeader

                val labelView = findViewById<TextView>(R.id.dream_next_label)
                if (header.isNullOrEmpty()) {
                    labelView?.text = ""
                    labelView?.visibility = View.GONE
                } else {
                    labelView?.text = header
                    labelView?.visibility = View.VISIBLE
                }

                val nextNameView = findViewById<TextView>(R.id.dream_next_name)
                nextNameView?.text = dynamicState.activeName

                val nextTimeView = findViewById<TextView>(R.id.dream_next_time)
                nextTimeView?.textDirection = View.TEXT_DIRECTION_LTR
                nextTimeView?.text = dynamicState.activeTime

                val nextCountdownView = findViewById<TextView>(R.id.dream_next_countdown)
                nextCountdownView?.text = dynamicState.countdownText
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }
}