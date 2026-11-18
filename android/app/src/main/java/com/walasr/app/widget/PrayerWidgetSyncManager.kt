package com.walasr.app.widget

import android.content.BroadcastReceiver
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.util.Log
import androidx.core.content.ContextCompat

/**
 * PrayerWidgetSyncManager
 *
 * Écoute dynamiquement le déverrouillage lorsque le processus de l'application est actif.
 * Les broadcasts implicites de déverrouillage ne peuvent pas réveiller un receiver déclaré
 * dans le manifeste sur les versions Android ciblées.
 */
object PrayerWidgetSyncManager {

    private const val TAG = "PrayerWidgetSync"
    private const val PREFS_NAME = "com.walasr.app.widget_refresh"
    private const val KEY_LAST_SYSTEM_REFRESH = "last_system_refresh"
    private const val KEY_LAST_DATA_REFRESH = "last_data_refresh"
    private const val SYSTEM_REFRESH_DEBOUNCE_MS = 10_000L
    private const val DATA_REFRESH_INTERVAL_MS = 3 * 60 * 1000L
    /** Cadence de régénération du SVG de la bannière pendant les crépuscules (les couleurs y changent vite). */
    private const val TWILIGHT_DATA_REFRESH_INTERVAL_MS = 5 * 60 * 1000L
    private const val TWILIGHT_MIN_ALT = -14f
    private const val TWILIGHT_MAX_ALT = 8f
    @Volatile
    private var isRegistered = false
    private val refreshLock = Any()

    private val unlockReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val action = intent?.action ?: return
            Log.d(TAG, "Event captured by dynamic receiver: $action")
            val appContext = context?.applicationContext ?: return
            val pendingResult = goAsync()
            try {
                handleSystemRefresh(appContext, action) {
                    pendingResult.finish()
                }
            } catch (e: Exception) {
                pendingResult.finish()
                Log.e(TAG, "Unlock-triggered widget refresh failed", e)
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

    fun handleSystemRefresh(
        context: Context,
        action: String?,
        onRefreshComplete: () -> Unit = {}
    ) {
        val appContext = context.applicationContext ?: context
        if (!hasWidgets(appContext)) {
            onRefreshComplete()
            return
        }

        val now = System.currentTimeMillis()
        val shouldStartDataRefresh = synchronized(refreshLock) {
            val prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val lastRefresh = prefs.getLong(KEY_LAST_SYSTEM_REFRESH, 0L)
            if (now >= lastRefresh && now - lastRefresh < SYSTEM_REFRESH_DEBOUNCE_MS) {
                return@synchronized false
            }

            val lastDataRefresh = prefs.getLong(KEY_LAST_DATA_REFRESH, 0L)
            val refreshData = now < lastDataRefresh || now - lastDataRefresh >= DATA_REFRESH_INTERVAL_MS
            prefs.edit()
                .putLong(KEY_LAST_SYSTEM_REFRESH, now)
                .apply {
                    if (refreshData) putLong(KEY_LAST_DATA_REFRESH, now)
                }
                .apply()
            refreshData
        }

        Log.d(TAG, "Refreshing widgets after system event: $action; data refresh=$shouldStartDataRefresh")
        if (shouldStartDataRefresh) {
            startBackgroundDataRefresh(appContext)
        }
        refreshAllWidgets(appContext, onRefreshComplete)
    }

    private fun hasWidgets(context: Context): Boolean {
        val manager = AppWidgetManager.getInstance(context)
        val providers = listOf(
            PrayerWidgetProvider::class.java,
            PrayerWidgetSmallProvider::class.java,
            PrayerWidgetHijriSquareProvider::class.java,
            PrayerWidgetHijriProvider::class.java,
            PrayerWidgetFullProvider::class.java,
            PrayerWidgetVerseProvider::class.java,
            PrayerWidgetCelestialProvider::class.java,
            PrayerWidgetDashboardProvider::class.java
        )
        return providers.any { provider ->
            manager.getAppWidgetIds(ComponentName(context, provider)).isNotEmpty()
        }
    }

    /**
     * Régénère le SVG de la bannière (tâche JS en arrière-plan) toutes les 5 minutes pendant les crépuscules,
     * déclenché par le rendu minute des widgets. Hors crépuscule, la cadence reste événementielle.
     * Fenêtre volontairement large (−14° à +8°) : l'estimation par les horaires de prière peut s'écarter de ~4°.
     * Le plancher partagé KEY_LAST_DATA_REFRESH évite toute boucle (la sync JS rappelle le rendu du widget).
     */
    fun refreshDataIfTwilight(context: Context, now: java.util.Calendar, json: org.json.JSONObject) {
        try {
            val appContext = context.applicationContext ?: context
            val estimated = BannerWidgetRenderer.computeSunAltitude(now, json)
            val exact = json.optJSONObject("astronomy")
                ?.takeIf { it.has("sunAlt") && !it.isNull("sunAlt") }
                ?.optDouble("sunAlt")?.toFloat()
            val inTwilight = estimated in TWILIGHT_MIN_ALT..TWILIGHT_MAX_ALT ||
                (exact != null && exact in TWILIGHT_MIN_ALT..TWILIGHT_MAX_ALT)
            if (!inTwilight) return

            val nowMs = System.currentTimeMillis()
            val shouldRefresh = synchronized(refreshLock) {
                val prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val last = prefs.getLong(KEY_LAST_DATA_REFRESH, 0L)
                val due = nowMs < last || nowMs - last >= TWILIGHT_DATA_REFRESH_INTERVAL_MS
                if (due) prefs.edit().putLong(KEY_LAST_DATA_REFRESH, nowMs).apply()
                due
            }
            if (shouldRefresh) {
                Log.d(TAG, "Twilight data refresh (sunAlt≈$estimated)")
                startBackgroundDataRefresh(appContext)
            }
        } catch (e: Exception) {
            Log.w(TAG, "Twilight data refresh check failed", e)
        }
    }

    private fun startBackgroundDataRefresh(context: Context) {
        try {
            com.facebook.react.HeadlessJsTaskService.acquireWakeLockNow(context)
            val service = context.startService(Intent(context, PrayerWidgetRefreshTaskService::class.java))
            if (service == null) {
                context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .remove(KEY_LAST_DATA_REFRESH)
                    .apply()
                Log.w(TAG, "Background widget refresh service was not started")
            }
        } catch (e: Exception) {
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .remove(KEY_LAST_DATA_REFRESH)
                .apply()
            Log.w(TAG, "Could not start background widget data refresh", e)
        }
    }

    /**
     * Déclenche la mise à jour complète et dynamique de l'ensemble des widgets Wal-Asr
     * ainsi que de la notification permanente de manière asynchrone et isolée.
     */
    fun refreshAllWidgets(context: Context, onRefreshComplete: () -> Unit = {}) {
        val appContext = context.applicationContext ?: context
        try {
            executor.execute {
                try {
                    try { PrayerWidgetProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Medium", e) }
                    try { PrayerWidgetSmallProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Small", e) }
                    try { PrayerWidgetHijriSquareProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err HijriSquare", e) }
                    try { PrayerWidgetHijriProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Hijri", e) }
                    try { PrayerWidgetFullProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Full", e) }
                    try { PrayerWidgetVerseProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Verse", e) }
                    try { PrayerWidgetCelestialProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Celestial", e) }
                    try { PrayerWidgetDashboardProvider.requestUpdate(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Dashboard", e) }
                    try { PrayerNotificationManager.updateOngoingNotification(appContext) } catch (e: Throwable) { Log.e(TAG, "Err Notif", e) }
                } finally {
                    onRefreshComplete()
                }
            }
        } catch (e: Exception) {
            onRefreshComplete()
            throw e
        }
    }
}
