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
        setScreenBright(false)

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

    private fun updateBattery() {
        val intent = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED)) ?: return
        val level = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
        val scale = intent.getIntExtra(BatteryManager.EXTRA_SCALE, -1)
        if (level < 0 || scale <= 0) return
        val percent = (level * 100) / scale
        val status = intent.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
        val charging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
            status == BatteryManager.BATTERY_STATUS_FULL
        findViewById<BatteryGaugeView>(R.id.dream_battery_gauge)?.setLevel(percent, charging)
        findViewById<TextView>(R.id.dream_battery)?.text = "$percent %"
    }

    private fun updateDisplay() {
        val now = Calendar.getInstance()
        val sec = now.get(Calendar.SECOND)

        // 1. Horloge HH:mm
        val timeFormat = SimpleDateFormat("HH:mm", Locale.getDefault())
        findViewById<TextView>(R.id.dream_time_hm)?.text = timeFormat.format(now.time)

        // 2. Anti-Burn-In Pixel Shifting (déplacement de ±8px chaque minute à la seconde 0)
        if (sec == 0 && contentView != null) {
            val offsets = floatArrayOf(-8f, -5f, -2f, 0f, 3f, 6f, 8f)
            contentView?.translationX = offsets[Random.nextInt(offsets.size)]
            contentView?.translationY = offsets[Random.nextInt(offsets.size)]
        }

        // 3. Date Grégorienne
        val dateFormat = SimpleDateFormat("EEEE d MMMM yyyy", Locale.getDefault())
        val dateStr = dateFormat.format(now.time).replaceFirstChar { it.uppercase() }
        findViewById<TextView>(R.id.dream_gregorian)?.text = dateStr

        updateBattery()

        // 4. Données de prière depuis SharedPreferences
        val prefs = getSharedPreferences(PrayerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
        val rawJson = prefs.getString(PrayerWidgetProvider.PREFS_KEY_PAYLOAD, null) ?: return

        try {
            val json = JSONObject(rawJson)
            val cityName = json.optString("cityName", "Wal-Asr")
            val hijriDate = json.optString("hijriDate", "")
            val language = json.optString("language", "fr")

            findViewById<TextView>(R.id.dream_location)?.text = cityName
            findViewById<TextView>(R.id.dream_hijri)?.text = hijriDate

            val dynamicState = PrayerWidgetUpdater.computeCurrentPrayerState(json)
            val header = if (language == "ar") "الصلاة القادمة" else if (language == "en") "NEXT PRAYER" else "PROCHAINE PRIÈRE"

            findViewById<TextView>(R.id.dream_next_label)?.text = header
            findViewById<TextView>(R.id.dream_next_name)?.text = dynamicState.activeName
            findViewById<TextView>(R.id.dream_next_time)?.text = dynamicState.activeTime
            findViewById<TextView>(R.id.dream_next_countdown)?.text = dynamicState.countdownText
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
}
