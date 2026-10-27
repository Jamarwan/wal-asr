package com.walasr.app.widget

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

class PrayerWidgetRefreshReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_DATE_CHANGED,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED -> {
                val pendingResult = goAsync()
                try {
                    PrayerWidgetSyncManager.handleSystemRefresh(context, intent.action) {
                        pendingResult.finish()
                    }
                } catch (e: Exception) {
                    pendingResult.finish()
                    Log.e("PrayerWidgetRefreshReceiver", "System-triggered widget refresh failed", e)
                }
            }
        }
    }
}
