package com.walasr.app.adhan

import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

/**
 * Headless JS task triggered after a native adhan alarm fires.
 * Allows Wal-Asr to roll the 7-day scheduling window in the background (topup)
 * even if the app remains completely closed and visual Notifee notifications are bypassed.
 */
class AdhanReplanTaskService : HeadlessJsTaskService() {
    override fun getTaskConfig(intent: Intent?): HeadlessJsTaskConfig? {
        return HeadlessJsTaskConfig(
            "WalAsrReplanTask",
            Arguments.createMap(),
            30000L,
            true
        )
    }
}
