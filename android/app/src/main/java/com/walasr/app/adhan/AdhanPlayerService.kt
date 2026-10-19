package com.walasr.app.adhan

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.util.Log
import androidx.core.app.NotificationCompat
import com.walasr.app.MainActivity
import com.walasr.app.R
import java.util.Locale

/**
 * AdhanPlayerService - Foreground Service for Adhan audio playback on STREAM_ALARM.
 *
 * WHY A FOREGROUND SERVICE:
 * When adhan is played as a NotificationChannel sound, pulling down the notification
 * shade on MIUI/HyperOS/Samsung causes the system to call NotificationPlayer.stop()
 * cutting the adhan. This service is completely independent of the notification
 * subsystem sound lifecycle:
 *   - Plays through Silent / Vibrate mode (STREAM_ALARM is never silenced by ringer)
 *   - Not interrupted when notification shade is pulled down
 *   - Not interrupted by other notifications arriving
 *   - Continues while screen is off (partial wake lock held by MediaPlayer)
 *   - Stopped only by explicit Intent (Stop button / service destruction)
 *
 * AUDIO FOCUS:
 * Requests AUDIOFOCUS_GAIN_TRANSIENT on STREAM_ALARM. LOSS_TRANSIENT events
 * (caused by notification shade, brief alerts) are intentionally ignored so the
 * adhan keeps playing. Only a permanent AUDIOFOCUS_LOSS (e.g. phone call) stops it.
 *
 * RELIABILITY RULES:
 *   - startForeground() is called immediately for every PLAY command (the only action
 *     sent through startForegroundService()), otherwise Android 8+ crashes with
 *     ForegroundServiceDidNotStartInTimeException. STOP never enters the foreground.
 *   - MediaPlayer is prepared asynchronously (never blocks the main thread on
 *     content:// URIs).
 *   - A safety timeout stops the service if playback hangs.
 */
class AdhanPlayerService : Service() {

    companion object {
        const val ACTION_PLAY = "com.walasr.app.adhan.ACTION_PLAY"
        const val ACTION_STOP = "com.walasr.app.adhan.ACTION_STOP"
        const val ACTION_SNOOZE = "com.walasr.app.adhan.ACTION_SNOOZE"
        // Extra: bundled res/raw filename without extension (e.g. "adhan_makkah") or a sound key
        const val EXTRA_SOUND = "sound_name"
        // Extra: optional content:// or file:// URI for custom audio
        const val EXTRA_URI = "sound_uri"
        // Extra: prayer name for the notification title
        const val EXTRA_PRAYER = "prayer_name"
        // Extra: prayer body text (e.g. "C'est l'heure de... \n Ensuite : ...")
        const val EXTRA_BODY = "prayer_body"
        const val NOTIFICATION_ID = 9001
        const val CHANNEL_ID = "wal_asr_adhan_service_v2"
        private const val LEGACY_CHANNEL_ID = "wal_asr_adhan_service"
        private const val TAG = "AdhanPlayerService"
        private const val FALLBACK_SOUND = "adhan_makkah"
        // Longest bundled adhan is ~5 min; 10 min covers long custom files.
        private const val MAX_PLAYBACK_MS = 10 * 60 * 1000L

        /** True while an adhan is being played (read by AdhanPlayerModule.isPlaying). */
        @Volatile
        var isPlaying: Boolean = false
            private set

        fun playIntent(context: Context, soundName: String, prayerName: String = "", prayerBody: String = ""): Intent =
            Intent(context, AdhanPlayerService::class.java).apply {
                action = ACTION_PLAY
                putExtra(EXTRA_SOUND, soundName)
                putExtra(EXTRA_PRAYER, prayerName)
                putExtra(EXTRA_BODY, prayerBody)
            }

        fun playUriIntent(context: Context, uri: String, prayerName: String = "", prayerBody: String = ""): Intent =
            Intent(context, AdhanPlayerService::class.java).apply {
                action = ACTION_PLAY
                putExtra(EXTRA_URI, uri)
                putExtra(EXTRA_PRAYER, prayerName)
                putExtra(EXTRA_BODY, prayerBody)
            }

        fun stopIntent(context: Context): Intent =
            Intent(context, AdhanPlayerService::class.java).apply {
                action = ACTION_STOP
            }

        fun snoozeIntent(context: Context): Intent =
            Intent(context, AdhanPlayerService::class.java).apply {
                action = ACTION_SNOOZE
            }
    }

    private var player: MediaPlayer? = null
    private var audioManager: AudioManager? = null
    private var focusRequest: AudioFocusRequest? = null
    private val handler = Handler(Looper.getMainLooper())
    private var currentSound: String? = null
    private var currentUri: String? = null
    private var currentPrayer: String = ""
    private var currentBody: String = ""

    private val safetyStop = Runnable {
        Log.w(TAG, "Safety timeout reached - stopping adhan")
        onPlaybackCompleted()
    }

    private val alarmAttrs: AudioAttributes by lazy {
        AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
    }

    // ---- Lifecycle -----------------------------------------------------------

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        ensureNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                handleStop()
                return START_NOT_STICKY
            }
            ACTION_SNOOZE -> {
                handleSnooze()
                return START_NOT_STICKY
            }
            ACTION_PLAY -> {
                // proceed below
            }
            else -> {
                stopSelf()
                return START_NOT_STICKY
            }
        }

        currentSound = intent.getStringExtra(EXTRA_SOUND)
        currentUri = intent.getStringExtra(EXTRA_URI)
        currentPrayer = intent.getStringExtra(EXTRA_PRAYER).orEmpty()
        currentBody = intent.getStringExtra(EXTRA_BODY).orEmpty()

        // Must be called promptly after startForegroundService().
        try {
            enterForeground(currentPrayer, currentBody)
        } catch (e: Exception) {
            Log.e(TAG, "startForeground refused by the system", e)
            stopSelf()
            return START_NOT_STICKY
        }

        stopPlayback()
        val dataUri = when {
            !currentUri.isNullOrBlank() -> Uri.parse(currentUri)
            !currentSound.isNullOrBlank() -> rawUri(currentSound!!)
            else -> null
        }
        if (dataUri == null) {
            Log.e(TAG, "No sound specified")
            handleStop()
            return START_NOT_STICKY
        }

        requestAudioFocus()
        startPlayer(dataUri, allowFallback = currentUri != null)
        return START_NOT_STICKY
    }

    private fun handleStop() {
        stopPlayback()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(true)
        }
        val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        mgr.cancel(NOTIFICATION_ID)
        stopSelf()
    }

    private fun handleSnooze() {
        val sound = currentSound
        val uri = currentUri
        val prayer = currentPrayer
        val body = currentBody
        handleStop()

        val snoozeAt = System.currentTimeMillis() + 10 * 60 * 1000L
        val snoozeEntry = AdhanAlarmScheduler.Entry(
            id = "${AdhanAlarmScheduler.SNOOZE_PREFIX}$snoozeAt",
            at = snoozeAt,
            sound = sound,
            uri = uri,
            prayer = prayer,
            body = body
        )
        AdhanAlarmScheduler.add(applicationContext, snoozeEntry)
        Log.d(TAG, "Adhan snoozed for 10 minutes at $snoozeAt")
    }

    override fun onDestroy() {
        stopPlayback()
        super.onDestroy()
    }

    // ---- Audio playback ------------------------------------------------------

    /**
     * Resolves a res/raw resource tolerantly:
     *   "adhan_madina" -> as-is, "madina" -> "adhan_madina", unknown -> adhan_makkah.
     */
    private fun rawUri(name: String): Uri {
        val candidates = listOf(name, "adhan_$name", FALLBACK_SOUND)
        val resId = candidates.firstNotNullOfOrNull { n ->
            resources.getIdentifier(n, "raw", packageName).takeIf { it != 0 }
        } ?: 0
        if (resources.getIdentifier(name, "raw", packageName) == 0) {
            Log.w(TAG, "Sound '$name' not found as-is, resolved to resId=$resId")
        }
        return Uri.parse("android.resource://$packageName/$resId")
    }

    /**
     * @param allowFallback when a custom URI fails (deleted file, revoked permission),
     *                      fall back to the default bundled adhan instead of silence.
     */
    private fun startPlayer(uri: Uri, allowFallback: Boolean) {
        val mp = MediaPlayer()
        player = mp
        try {
            mp.setAudioAttributes(alarmAttrs)
            mp.setWakeMode(applicationContext, PowerManager.PARTIAL_WAKE_LOCK)
            mp.setDataSource(this, uri)
            mp.setOnPreparedListener {
                if (player !== it) return@setOnPreparedListener
                it.start()
                isPlaying = true
                handler.postDelayed(safetyStop, MAX_PLAYBACK_MS)
                Log.d(TAG, "Adhan playing: $uri")
            }
            mp.setOnCompletionListener { onPlaybackCompleted() }
            mp.setOnErrorListener { failed, what, extra ->
                Log.e(TAG, "MediaPlayer error: what=$what extra=$extra uri=$uri")
                handleFailure(failed, allowFallback)
                true
            }
            mp.prepareAsync()
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start adhan: $uri", e)
            handleFailure(mp, allowFallback)
        }
    }

    private fun handleFailure(failed: MediaPlayer, allowFallback: Boolean) {
        if (player !== failed) return
        stopPlayback(keepFocus = allowFallback)
        if (allowFallback) {
            Log.w(TAG, "Custom audio failed - falling back to $FALLBACK_SOUND")
            startPlayer(rawUri(FALLBACK_SOUND), allowFallback = false)
        } else {
            stopSelf()
        }
    }

    private fun stopPlayback(keepFocus: Boolean = false) {
        handler.removeCallbacks(safetyStop)
        player?.let { mp ->
            player = null
            try {
                if (isPlaying) mp.stop()
            } catch (_: IllegalStateException) {
                // Not started yet (still preparing) - release() is enough.
            }
            mp.release()
        }
        isPlaying = false
        if (!keepFocus) releaseAudioFocus()
    }

    // ---- Audio focus ---------------------------------------------------------

    private val focusListener = AudioManager.OnAudioFocusChangeListener { change ->
        if (change == AudioManager.AUDIOFOCUS_LOSS) {
            // Phone call or another alarm permanently took focus - stop gracefully
            Log.d(TAG, "Permanent audio focus loss - stopping adhan")
            stopSelf()
        }
        // LOSS_TRANSIENT and LOSS_TRANSIENT_CAN_DUCK are intentionally ignored:
        // pulling the notification shade triggers these transiently on MIUI/HyperOS.
    }

    private fun requestAudioFocus() {
        val am = audioManager ?: return
        if (focusRequest != null) return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(alarmAttrs)
                .setAcceptsDelayedFocusGain(false)
                .setWillPauseWhenDucked(false)
                .setOnAudioFocusChangeListener(focusListener, handler)
                .build()
            focusRequest = req
            am.requestAudioFocus(req)
        } else {
            @Suppress("DEPRECATION")
            am.requestAudioFocus(focusListener, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
        }
    }

    private fun releaseAudioFocus() {
        val am = audioManager ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            focusRequest?.let { am.abandonAudioFocusRequest(it) }
        } else {
            @Suppress("DEPRECATION")
            am.abandonAudioFocus(focusListener)
        }
        focusRequest = null
    }

    // ---- Foreground notification & actions ----------------------------------

    private data class Labels(val channel: String, val title: String, val stop: String, val snooze: String, val body: String, val close: String)

    private fun labels(): Labels = when (Locale.getDefault().language) {
        "ar" -> Labels("وَالْعَصْرِ · الأذان", "الأذان", "إيقاف", "إعادة التنبيه", "حان وقت الصلاة", "إغلاق")
        "en" -> Labels("Wal-Asr · Adhan", "Call to prayer", "Stop", "Snooze", "It is time for prayer", "Close")
        else -> Labels("Wal-Asr · Adhan", "Appel à la prière", "Arrêter", "Rappeler", "C'est l'heure de la prière", "Fermer")
    }

    private fun ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        try {
            mgr.deleteNotificationChannel(LEGACY_CHANNEL_ID)
        } catch (_: Exception) {}
        val ch = NotificationChannel(
            CHANNEL_ID,
            labels().channel,
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            setShowBadge(true)
            enableVibration(true)
            // Silent channel sound because MediaPlayer handles audio output directly on STREAM_ALARM.
            setSound(null, null)
        }
        mgr.createNotificationChannel(ch)
    }

    private fun enterForeground(prayerName: String, prayerBody: String) {
        val notification = buildForegroundNotification(prayerName, prayerBody)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun buildForegroundNotification(prayerName: String, prayerBody: String): Notification {
        val l = labels()
        val pendingOpen = PendingIntent.getActivity(
            this, 0,
            Intent(this, MainActivity::class.java).apply { flags = Intent.FLAG_ACTIVITY_SINGLE_TOP },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val pendingStop = PendingIntent.getService(
            this, 1, stopIntent(this),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val title = prayerName.ifBlank { l.title }
        val body = prayerBody.ifBlank { l.body }

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.notification_icon)
            .setColor(Color.parseColor("#46A081"))
            .setShowWhen(false)
            .setContentTitle(title)
            .setContentText(body.substringBefore('\n'))
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(pendingOpen)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, l.stop, pendingStop)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setOngoing(true)
            .setTimeoutAfter(10 * 60 * 1000L) // Disparaît automatiquement après 10 minutes
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .build()
    }

    private fun onPlaybackCompleted() {
        stopPlayback()
        // Detach the notification so it stays visible in the notification shade even after the audio finishes
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_DETACH)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(false)
        }
        postFinishedNotification()
        stopSelf()
    }

    private fun postFinishedNotification() {
        val l = labels()
        val pendingOpen = PendingIntent.getActivity(
            this, 0,
            Intent(this, MainActivity::class.java).apply { flags = Intent.FLAG_ACTIVITY_SINGLE_TOP },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val pendingClose = PendingIntent.getBroadcast(
            this, 2,
            AdhanAlarmReceiver.dismissIntent(this),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val title = currentPrayer.ifBlank { l.title }
        val body = currentBody.ifBlank { l.body }

        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.notification_icon)
            .setColor(Color.parseColor("#46A081"))
            .setShowWhen(false)
            .setContentTitle(title)
            .setContentText(body.substringBefore('\n'))
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(pendingOpen)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, l.close, pendingClose)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setOngoing(false)
            .setAutoCancel(true)
            .setTimeoutAfter(10 * 60 * 1000L) // Disparaît automatiquement après 10 minutes
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .build()

        val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        mgr.notify(NOTIFICATION_ID, notification)
    }
}
