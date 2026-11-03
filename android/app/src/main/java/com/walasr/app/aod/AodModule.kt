package com.walasr.app.aod

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.provider.Settings
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule

class AodModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private var powerReceiver: BroadcastReceiver? = null

    init {
        registerPowerReceiver()
    }

    override fun getName(): String = "WalAsrAod"

    private fun registerPowerReceiver() {
        if (powerReceiver != null) return

        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_POWER_CONNECTED)
            addAction(Intent.ACTION_POWER_DISCONNECTED)
        }

        powerReceiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                when (intent?.action) {
                    Intent.ACTION_POWER_CONNECTED -> sendEvent("onPowerConnected", true)
                    Intent.ACTION_POWER_DISCONNECTED -> sendEvent("onPowerDisconnected", false)
                }
            }
        }

        try {
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU) {
                reactContext.registerReceiver(powerReceiver, filter, Context.RECEIVER_EXPORTED)
            } else {
                reactContext.registerReceiver(powerReceiver, filter)
            }
        } catch (e: Exception) {
            try {
                if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU) {
                    reactContext.applicationContext.registerReceiver(powerReceiver, filter, Context.RECEIVER_EXPORTED)
                } else {
                    reactContext.applicationContext.registerReceiver(powerReceiver, filter)
                }
            } catch (e2: Exception) {
                e2.printStackTrace()
            }
        }
    }

    private fun sendEvent(eventName: String, isConnected: Boolean) {
        if (reactContext.hasActiveReactInstance()) {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit(eventName, isConnected)
        }
    }

    @ReactMethod
    fun isCharging(promise: Promise) {
        try {
            val batteryFilter = IntentFilter(Intent.ACTION_BATTERY_CHANGED)
            val batteryStatus = reactContext.registerReceiver(null, batteryFilter)
            val status = batteryStatus?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
            val isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
                             status == BatteryManager.BATTERY_STATUS_FULL
            promise.resolve(isCharging)
        } catch (e: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun getBatteryStatus(promise: Promise) {
        try {
            val intent = reactContext.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
            val level = intent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
            val scale = intent?.getIntExtra(BatteryManager.EXTRA_SCALE, -1) ?: -1
            val status = intent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
            if (level < 0 || scale <= 0) {
                promise.resolve(null)
                return
            }
            val map = com.facebook.react.bridge.Arguments.createMap()
            map.putInt("level", (level * 100) / scale)
            map.putBoolean(
                "charging",
                status == BatteryManager.BATTERY_STATUS_CHARGING ||
                    status == BatteryManager.BATTERY_STATUS_FULL
            )
            promise.resolve(map)
        } catch (e: Exception) {
            promise.resolve(null)
        }
    }

    @ReactMethod
    fun openScreensaverSettings(promise: Promise) {
        try {
            val intent = Intent(Settings.ACTION_DREAM_SETTINGS).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            try {
                // Repli vers les paramètres d'affichage si ACTION_DREAM_SETTINGS n'est pas direct
                val fallbackIntent = Intent(Settings.ACTION_DISPLAY_SETTINGS).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK
                }
                reactContext.startActivity(fallbackIntent)
                promise.resolve(true)
            } catch (e2: Exception) {
                promise.reject("ERR_DREAM", "Impossible d'ouvrir les paramètres d'écran de veille", e2)
            }
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Nécessaire pour EventEmitter React Native
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Nécessaire pour EventEmitter React Native
    }
}
