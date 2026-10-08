package com.walasr.app.adhan

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.walasr.app.MainActivity
import com.walasr.app.R

/**
 * AdhanAlarmReceiver
 *  - ACTION_FIRE: an adhan alarm fired -> start AdhanPlayerService right away.
 *    If Android refuses the foreground service (exact alarms revoked + background
 *    restriction), post a high-priority notification whose channel carries the adhan
 *    sound, so the user is never left in silence.
 *  - BOOT_COMPLETED / MY_PACKAGE_REPLACED / TIME_SET / TIMEZONE_CHANGED /
 *    SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED: re-arm persisted alarms.
 */
class AdhanAlarmReceiver : BroadcastReceiver() {

    companion object {
        const val ACTION_FIRE = "com.walasr.app.adhan.ACTION_FIRE"
        const val ACTION_DISMISS = "com.walasr.app.adhan.ACTION_DISMISS"
        const val EXTRA_ID = "adhan_id"
        private const val TAG = "AdhanAlarmReceiver"
        private const val FALLBACK_NOTIFICATION_ID = 9002

        fun dismissIntent(context: Context): Intent =
            Intent(context, AdhanAlarmReceiver::class.java).apply {
                action = ACTION_DISMISS
            }
    }

    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            ACTION_DISMISS -> {
                val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                mgr.cancel(AdhanPlayerService.NOTIFICATION_ID)
            }
            ACTION_FIRE -> fire(context, intent)
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED,
            "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" ->
                AdhanAlarmScheduler.rearmAll(context)
        }
    }

    private fun fire(context: Context, intent: Intent) {
        val id = intent.getStringExtra(EXTRA_ID).orEmpty()
        val stored = AdhanAlarmScheduler.consume(context, id)
        val sound = stored?.sound ?: intent.getStringExtra(AdhanPlayerService.EXTRA_SOUND)
        val uri = stored?.uri ?: intent.getStringExtra(AdhanPlayerService.EXTRA_URI)
        val prayer = stored?.prayer ?: intent.getStringExtra(AdhanPlayerService.EXTRA_PRAYER).orEmpty()
        val body = stored?.body ?: intent.getStringExtra(AdhanPlayerService.EXTRA_BODY).orEmpty()

        val serviceIntent = if (!uri.isNullOrBlank()) {
            AdhanPlayerService.playUriIntent(context, uri, prayer, body)
        } else {
            AdhanPlayerService.playIntent(context, sound ?: "adhan_makkah", prayer, body)
        }

        try {
            ContextCompat.startForegroundService(context, serviceIntent)
            Log.d(TAG, "Adhan service started for $id")
        } catch (e: Exception) {
            Log.e(TAG, "Foreground service refused for $id - sound notification fallback", e)
            postFallbackNotification(context, sound ?: "adhan_makkah", prayer, body)
        }

        // Trigger background rolling horizon topup via Headless JS
        if (!id.startsWith(AdhanAlarmScheduler.SNOOZE_PREFIX)) {
            try {
                val replanIntent = Intent(context, AdhanReplanTaskService::class.java)
                com.facebook.react.HeadlessJsTaskService.acquireWakeLockNow(context)
                context.startService(replanIntent)
            } catch (e: Exception) {
                Log.w(TAG, "Could not start AdhanReplanTaskService for $id", e)
            }
        }
    }

    private fun postFallbackNotification(context: Context, sound: String, prayer: String, body: String = "") {
        val raw = if (context.resources.getIdentifier(sound, "raw", context.packageName) != 0) {
            sound
        } else {
            "adhan_makkah"
        }
        // Same id as the notifee sound channels => reuses the user's channel settings.
        val channelId = "wal_asr_adhan_$raw"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (mgr.getNotificationChannel(channelId) == null) {
                val attrs = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
                mgr.createNotificationChannel(
                    NotificationChannel(channelId, "Wal-Asr · Adhan", NotificationManager.IMPORTANCE_HIGH).apply {
                        setSound(Uri.parse("android.resource://${context.packageName}/raw/$raw"), attrs)
                        enableVibration(true)
                    }
                )
            }
        }
        val open = PendingIntent.getActivity(
            context, 0, Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val contentBody = body.ifBlank { "Wal-Asr" }
        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.notification_icon)
            .setColor(android.graphics.Color.parseColor("#46A081"))
            .setContentTitle(prayer.ifBlank { "Adhan" })
            .setContentText(contentBody.substringBefore('\n'))
            .setStyle(NotificationCompat.BigTextStyle().bigText(contentBody))
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setContentIntent(open)
            .setAutoCancel(true)
            .build()
        try {
            NotificationManagerCompat.from(context).notify(FALLBACK_NOTIFICATION_ID, notification)
        } catch (e: SecurityException) {
            Log.e(TAG, "POST_NOTIFICATIONS not granted - cannot alert", e)
        }
    }
}
