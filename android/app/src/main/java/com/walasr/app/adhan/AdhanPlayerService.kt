package com.walasr.app.adhan

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import com.walasr.app.MainActivity
import com.walasr.app.R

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
 *   - Continues while screen is off
 *   - Stopped only by explicit Intent (Stop button / service destruction)
 *
 * AUDIO FOCUS:
 * Requests AUDIOFOCUS_GAIN_TRANSIENT on STREAM_ALARM. LOSS_TRANSIENT events
 * (caused by notification shade, brief alerts) are intentionally ignored so the
 * adhan keeps playing. Only a permanent AUDIOFOCUS_LOSS (e.g. phone call) stops it.
 */
class AdhanPlayerService : Service() {

    companion object {
        const val ACTION_PLAY = "com.walasr.app.adhan.ACTION_PLAY"
        const val ACTION_STOP = "com.walasr.app.adhan.ACTION_STOP"
        // Extra: bundled res/raw filename without extension (e.g. "adhan_makkah")
        const val EXTRA_SOUND = "sound_name"
        // Extra: optional content:// or file:// URI for custom audio
        const val EXTRA_URI = "sound_uri"
        // Extra: prayer name for the notification title
        const val EXTRA_PRAYER = "prayer_name"
        const val NOTIFICATION_ID = 9001
        const val CHANNEL_ID = "wal_asr_adhan_service"
        private const val TAG = "AdhanPlayerService"

        fun playIntent(context: Context, soundName: String, prayerName: String = ""): Intent =
            Intent(context, AdhanPlayerService::class.java).apply {
                action = ACTION_PLAY
                putExtra(EXTRA_SOUND, soundName)
                putExtra(EXTRA_PRAYER, prayerName)
            }

        fun playUriIntent(context: Context, uri: String, prayerName: String = ""): Intent =
            Intent(context, AdhanPlayerService::class.java).apply {
                action = ACTION_PLAY
                putExtra(EXTRA_URI, uri)
                putExtra(EXTRA_PRAYER, prayerName)
            }

        fun stopIntent(context: Context): Intent =
            Intent(context, AdhanPlayerService::class.java).apply {
                action = ACTION_STOP
            }
    }

    private var player: MediaPlayer? = null
    private var audioManager: AudioManager? = null
    private var focusRequest: AudioFocusRequest? = null

    // ---- Lifecycle -----------------------------------------------------------

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        ensureNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_PLAY -> {
                stopPlayback()
                val soundName = intent.getStringExtra(EXTRA_SOUND)
                val soundUri = intent.getStringExtra(EXTRA_URI)
                val prayerName = intent.getStringExtra(EXTRA_PRAYER) ?: ""
                startForeground(NOTIFICATION_ID, buildForegroundNotification(prayerName))
                requestAudioFocus()
                play(soundName, soundUri)
            }
            ACTION_STOP -> stopSelf()
        }
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        stopPlayback()
        super.onDestroy()
    }

    // ---- Audio playback ------------------------------------------------------

    private fun play(soundName: String?, soundUri: String?) {
        try {
            val mp = MediaPlayer()
            val audioAttrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
            mp.setAudioAttributes(audioAttrs)

            when {
                soundUri != null -> {
                    mp.setDataSource(this, Uri.parse(soundUri))
                }
                soundName != null -> {
                    val resId = resources.getIdentifier(soundName, "raw", packageName)
                    val effectiveResId = if (resId != 0) resId else {
                        Log.w(TAG, "Sound not found: $soundName, falling back to adhan_makkah")
                        resources.getIdentifier("adhan_makkah", "raw", packageName)
                    }
                    val uri = Uri.parse("android.resource://$packageName/$effectiveResId")
                    mp.setDataSource(this, uri)
                }
                else -> {
                    Log.e(TAG, "No sound specified")
                    stopSelf()
                    return
                }
            }

            mp.setOnCompletionListener { stopSelf() }
            mp.setOnErrorListener { _, what, extra ->
                Log.e(TAG, "MediaPlayer error: what=$what extra=$extra")
                stopSelf()
                true
            }
            mp.prepare()
            mp.start()
            player = mp
            Log.d(TAG, "Adhan playing: $soundName / $soundUri")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start adhan", e)
            stopSelf()
        }
    }

    private fun stopPlayback() {
        try {
            player?.apply { if (isPlaying) stop(); release() }
        } catch (e: Exception) {
            Log.w(TAG, "Error releasing MediaPlayer", e)
        }
        player = null
        releaseAudioFocus()
    }

    // ---- Audio focus ---------------------------------------------------------

    private val focusListener = AudioManager.OnAudioFocusChangeListener { change ->
        when (change) {
            AudioManager.AUDIOFOCUS_LOSS -> {
                // Phone call or another alarm permanently took focus - stop gracefully
                Log.d(TAG, "Permanent audio focus loss - stopping adhan")
                stopSelf()
            }
            // LOSS_TRANSIENT and LOSS_TRANSIENT_CAN_DUCK are intentionally ignored:
            // pulling the notification shade triggers these transiently on MIUI/HyperOS.
            // The whole point of this service is to keep playing through those events.
        }
    }

    private fun requestAudioFocus() {
        val am = audioManager ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val attrs = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
            val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(attrs)
                .setAcceptsDelayedFocusGain(false)
                .setWillPauseWhenDucked(false)
                .setOnAudioFocusChangeListener(focusListener)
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
            focusRequest = null
        } else {
            @Suppress("DEPRECATION")
            am.abandonAudioFocus(focusListener)
        }
    }

    // ---- Foreground notification (required to keep service alive) ------------

    private fun ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (mgr.getNotificationChannel(CHANNEL_ID) == null) {
                val ch = NotificationChannel(
                    CHANNEL_ID,
                    "Wal-Asr Appel a la Priere",
                    NotificationManager.IMPORTANCE_MIN  // pas de heads-up, pas de son, invisible dans le shade
                ).apply {
                    setShowBadge(false)
                    enableVibration(false)
                    setSound(null, null)
                }
                mgr.createNotificationChannel(ch)
            }
        }
    }

    private fun buildForegroundNotification(prayerName: String): Notification {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val pendingOpen = PendingIntent.getActivity(
            this, 0, openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val pendingStop = PendingIntent.getService(
            this, 1, stopIntent(this),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val title = if (prayerName.isNotBlank()) prayerName else "Appel a la Priere"
        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.notification_icon)
            .setContentTitle(title)
            .setContentText("Wal-Asr")
            .setContentIntent(pendingOpen)
            .addAction(android.R.drawable.ic_delete, "Arreter", pendingStop)
            .setOngoing(true)
            .setSilent(true)
            .setVisibility(NotificationCompat.VISIBILITY_SECRET) // masqué sur écran verrouillé
            .setPriority(NotificationCompat.PRIORITY_MIN)        // pas de heads-up, pas de son
        // Sur Android 12+ (API 31) : différer l'affichage pour éviter le flash
        // de notification lors du lancement du service.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            builder.setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_DEFERRED)
        }
        return builder.build()
    }
}
