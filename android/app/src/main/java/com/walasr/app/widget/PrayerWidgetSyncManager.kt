package com.walasr.app.widget

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.SystemClock
import android.util.Log
import androidx.core.content.ContextCompat

/**
 * PrayerWidgetSyncManager
 *
 * Gère l'écoute dynamique des événements système de déverrouillage de l'appareil (USER_PRESENT)
 * et d'allumage de l'écran (SCREEN_ON), contournant les restrictions introduites dans
 * Android 8.0+ (API 26+) qui bloquent la livraison de l'intent implicite Intent.ACTION_USER_PRESENT
 * aux récepteurs déclarés statiquement dans AndroidManifest.xml.
 */
object PrayerWidgetSyncManager {

    private const val TAG = "PrayerWidgetSync"
    @Volatile
    private var isRegistered = false
    private var lastRefreshUptimeMs = 0L

    private val unlockReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val action = intent?.action ?: return
            val nowUptime = SystemClock.uptimeMillis()
            Log.d(TAG, "Event captured by dynamic receiver: $action")

            when (action) {
                Intent.ACTION_USER_PRESENT -> {
                    // Toujours actualiser immédiatement lorsque l'utilisateur déverrouille le téléphone
                    lastRefreshUptimeMs = nowUptime
                    context?.let { refreshAllWidgets(it) }
                }
                Intent.ACTION_SCREEN_ON -> {
                    // Allumage d'écran : filtrage anti-rebond (10 s) pour éviter le double recalcul
                    // si l'utilisateur déverrouille immédiatement dans la foulée
                    if (nowUptime - lastRefreshUptimeMs > 10_000L) {
                        lastRefreshUptimeMs = nowUptime
                        context?.let { refreshAllWidgets(it) }
                    }
                }
            }
        }
    }

    /**
     * Enregistre le récepteur dynamique auprès de l'ApplicationContext.
     * Compatible avec Android 14+ (RECEIVER_EXPORTED requis pour les broadcasts système).
     */
    @Synchronized
    fun register(context: Context) {
        if (isRegistered) return
        try {
            val appContext = context.applicationContext ?: context
            val filter = IntentFilter().apply {
                addAction(Intent.ACTION_USER_PRESENT)
                addAction(Intent.ACTION_SCREEN_ON)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                ContextCompat.registerReceiver(
                    appContext,
                    unlockReceiver,
                    filter,
                    ContextCompat.RECEIVER_EXPORTED
                )
            } else {
                appContext.registerReceiver(unlockReceiver, filter)
            }
            isRegistered = true
            Log.d(TAG, "PrayerWidgetSyncManager registered successfully")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to register PrayerWidgetSyncManager", e)
        }
    }

    private val executor = java.util.concurrent.Executors.newSingleThreadExecutor()

    /**
     * Déclenche la mise à jour complète et dynamique de l'ensemble des widgets Wal-Asr
     * ainsi que de la notification permanente de manière asynchrone et isolée.
     */
    fun refreshAllWidgets(context: Context) {
        val appContext = context.applicationContext ?: context
        executor.execute {
            try { PrayerWidgetProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Medium", e) }
            try { PrayerWidgetSmallProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Small", e) }
            try { PrayerWidgetHijriSquareProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err HijriSquare", e) }
            try { PrayerWidgetHijriProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Hijri", e) }
            try { PrayerWidgetFullProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Full", e) }
            try { PrayerWidgetVerseProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Verse", e) }
            try { PrayerWidgetCelestialProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Celestial", e) }
            try { PrayerWidgetDashboardProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Dashboard", e) }
            try { PrayerNotificationManager.updateOngoingNotification(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Notif", e) }
        }
    }
}
