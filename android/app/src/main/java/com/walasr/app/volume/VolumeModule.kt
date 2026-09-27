package com.walasr.app.volume

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.database.ContentObserver
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule

/**
 * Native Android module to synchronize the system media volume (STREAM_MUSIC)
 * bidirectionally with React Native audio components.
 *
 * - BroadcastReceiver listens for physical volume rocker changes & audio mode changes.
 * - ContentObserver on Settings.System captures changes across all Android vendors (MIUI, Samsung, Pixel).
 * - React Native events ("VolumeChanged") update in-app volume sliders in real-time.
 */
class VolumeModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext), LifecycleEventListener {

    override fun getName(): String = "VolumeModule"

    private val audioManager: AudioManager? by lazy {
        reactContext.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
    }

    private var isListening = false
    private var listenerCount = 0
    private var lastEmittedVolume: Double = -1.0
    private var lastEmittedMuted: Boolean? = null
    private var lastNonZeroVolume: Int = -1

    private val mainHandler = Handler(Looper.getMainLooper())

    private val volumeReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            checkAndEmitVolume()
        }
    }

    private val contentObserver = object : ContentObserver(mainHandler) {
        override fun onChange(selfChange: Boolean) {
            super.onChange(selfChange)
            checkAndEmitVolume()
        }
    }

    init {
        reactContext.addLifecycleEventListener(this)
    }

    private fun getMinVolume(): Int {
        val am = audioManager ?: return 0
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            try {
                am.getStreamMinVolume(AudioManager.STREAM_MUSIC)
            } catch (_: Exception) {
                0
            }
        } else {
            0
        }
    }

    private fun getMaxVolume(): Int {
        val am = audioManager ?: return 15
        return try {
            am.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
        } catch (_: Exception) {
            15
        }
    }

    private fun getCurrentRawVolume(): Int {
        val am = audioManager ?: return 0
        return try {
            am.getStreamVolume(AudioManager.STREAM_MUSIC)
        } catch (_: Exception) {
            0
        }
    }

    private fun getNormalizedVolume(): Double {
        val min = getMinVolume()
        val max = getMaxVolume()
        val current = getCurrentRawVolume()
        val range = max - min
        if (range <= 0) return 1.0
        return ((current - min).toDouble() / range.toDouble()).coerceIn(0.0, 1.0)
    }

    private fun isStreamMuted(): Boolean {
        val am = audioManager ?: return false
        val current = getCurrentRawVolume()
        if (current <= getMinVolume()) return true
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                am.isStreamMute(AudioManager.STREAM_MUSIC)
            } catch (_: Exception) {
                false
            }
        } else {
            false
        }
    }

    private fun createVolumePayload(): WritableMap {
        val vol = getNormalizedVolume()
        val muted = isStreamMuted()
        return Arguments.createMap().apply {
            putDouble("volume", vol)
            putBoolean("isMuted", muted)
        }
    }

    @Synchronized
    private fun checkAndEmitVolume(force: Boolean = false) {
        val vol = getNormalizedVolume()
        val muted = isStreamMuted()

        val raw = getCurrentRawVolume()
        if (raw > getMinVolume()) {
            lastNonZeroVolume = raw
        }

        // Avoid spamming JS with identical values unless forced
        if (!force && Math.abs(vol - lastEmittedVolume) < 0.005 && muted == lastEmittedMuted) {
            return
        }

        lastEmittedVolume = vol
        lastEmittedMuted = muted

        val payload = Arguments.createMap().apply {
            putDouble("volume", vol)
            putBoolean("isMuted", muted)
        }

        try {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                ?.emit("VolumeChanged", payload)
        } catch (_: Exception) {}
    }

    @Synchronized
    private fun startListeningInternal() {
        if (isListening) return
        isListening = true

        val filter = IntentFilter().apply {
            addAction("android.media.VOLUME_CHANGED_ACTION")
            addAction(AudioManager.RINGER_MODE_CHANGED_ACTION)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            try {
                reactContext.registerReceiver(volumeReceiver, filter, Context.RECEIVER_EXPORTED)
            } catch (_: Exception) {
                try {
                    reactContext.registerReceiver(volumeReceiver, filter)
                } catch (_: Exception) {}
            }
        } else {
            try {
                reactContext.registerReceiver(volumeReceiver, filter)
            } catch (_: Exception) {}
        }

        try {
            reactContext.contentResolver.registerContentObserver(
                Settings.System.CONTENT_URI,
                true,
                contentObserver
            )
        } catch (_: Exception) {}
    }

    @Synchronized
    private fun stopListeningInternal() {
        if (!isListening) return
        isListening = false

        try {
            reactContext.unregisterReceiver(volumeReceiver)
        } catch (_: Exception) {}

        try {
            reactContext.contentResolver.unregisterContentObserver(contentObserver)
        } catch (_: Exception) {}
    }

    @ReactMethod
    fun getVolume(promise: Promise) {
        try {
            promise.resolve(createVolumePayload())
        } catch (e: Exception) {
            promise.reject("GET_VOLUME_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun setVolume(volume: Double, showUI: Boolean, promise: Promise) {
        val am = audioManager
        if (am == null) {
            promise.resolve(false)
            return
        }
        try {
            val min = getMinVolume()
            val max = getMaxVolume()
            val range = max - min
            val clamped = volume.coerceIn(0.0, 1.0)
            val target = (min + Math.round(clamped * range)).toInt().coerceIn(min, max)

            val flags = if (showUI) AudioManager.FLAG_SHOW_UI else 0
            am.setStreamVolume(AudioManager.STREAM_MUSIC, target, flags)

            if (target > min) {
                lastNonZeroVolume = target
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && am.isStreamMute(AudioManager.STREAM_MUSIC)) {
                    am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_UNMUTE, 0)
                }
            }

            checkAndEmitVolume(force = true)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SET_VOLUME_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun setMuted(muted: Boolean, promise: Promise) {
        val am = audioManager
        if (am == null) {
            promise.resolve(false)
            return
        }
        try {
            val min = getMinVolume()
            val max = getMaxVolume()
            val current = getCurrentRawVolume()

            if (muted) {
                if (current > min) {
                    lastNonZeroVolume = current
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_MUTE, 0)
                }
                am.setStreamVolume(AudioManager.STREAM_MUSIC, min, 0)
            } else {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_UNMUTE, 0)
                }
                val restore = if (lastNonZeroVolume > min) {
                    lastNonZeroVolume
                } else {
                    (min + (max - min) / 2).coerceIn(min, max)
                }
                am.setStreamVolume(AudioManager.STREAM_MUSIC, restore, 0)
            }

            checkAndEmitVolume(force = true)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SET_MUTED_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun addListener(@Suppress("UNUSED_PARAMETER") eventName: String) {
        listenerCount++
        if (listenerCount == 1) {
            startListeningInternal()
        }
        mainHandler.post {
            checkAndEmitVolume(force = true)
        }
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        listenerCount = (listenerCount - count).coerceAtLeast(0)
        if (listenerCount == 0) {
            stopListeningInternal()
        }
    }

    override fun onHostResume() {
        if (listenerCount > 0) {
            startListeningInternal()
            checkAndEmitVolume(force = true)
        }
    }

    override fun onHostPause() {}

    override fun onHostDestroy() {
        stopListeningInternal()
    }

    override fun invalidate() {
        stopListeningInternal()
        super.invalidate()
    }
}
