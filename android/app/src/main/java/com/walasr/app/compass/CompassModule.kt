package com.walasr.app.compass

import android.content.Context
import android.content.Intent
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.hardware.display.DisplayManager
import android.os.Build
import android.view.Display
import android.view.Surface
import android.view.WindowManager
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule

/**
 * High-precision tilt-compensated Qibla Compass native module for Android.
 * Uses Sensor.TYPE_ROTATION_VECTOR (sensor fusion: gyro + accel + magnetometer),
 * remapped for display rotation, corrected to True North via GeomagneticField WMM model.
 */
class CompassModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), SensorEventListener {

  override fun getName(): String = "CompassModule"

  private val sensorManager: SensorManager? =
    reactContext.getSystemService(Context.SENSOR_SERVICE) as? SensorManager

  private val rotationMatrix = FloatArray(9)
  private val remapped = FloatArray(9)
  private val orientation = FloatArray(3)
  private val gravity = FloatArray(3)
  private val geomagnetic = FloatArray(3)
  private var haveGravity = false
  private var haveGeomagnetic = false

  private var declination = 0f
  private var listening = false
  private var usingRotationVector = false
  private var accuracyDegrees = ACCURACY_UNKNOWN

  @ReactMethod
  fun startUpdates(latitude: Double, longitude: Double) {
    val manager = sensorManager ?: return
    stopUpdates()

    declination =
      if (latitude.isFinite() && longitude.isFinite() && (latitude != 0.0 || longitude != 0.0)) {
        try {
          GeomagneticField(
            latitude.toFloat(),
            longitude.toFloat(),
            0f,
            System.currentTimeMillis(),
          ).declination
        } catch (_: Exception) {
          0f
        }
      } else {
        0f
      }

    val rotationVector = manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
    if (rotationVector != null) {
      manager.registerListener(this, rotationVector, SensorManager.SENSOR_DELAY_GAME)
      manager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)?.let {
        manager.registerListener(this, it, SensorManager.SENSOR_DELAY_NORMAL)
      }
      usingRotationVector = true
      listening = true
      return
    }

    val accelerometer = manager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
    val magnetometer = manager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)
    if (accelerometer != null && magnetometer != null) {
      manager.registerListener(this, accelerometer, SensorManager.SENSOR_DELAY_GAME)
      manager.registerListener(this, magnetometer, SensorManager.SENSOR_DELAY_GAME)
      usingRotationVector = false
      listening = true
    }
  }

  @ReactMethod
  fun stopUpdates() {
    if (!listening) return
    sensorManager?.unregisterListener(this)
    listening = false
    usingRotationVector = false
    haveGravity = false
    haveGeomagnetic = false
    accuracyDegrees = ACCURACY_UNKNOWN
  }

  @ReactMethod
  fun hasSystemCompass(promise: Promise) {
    promise.resolve(resolveSystemCompass() != null)
  }

  @ReactMethod
  fun openSystemCompass(promise: Promise) {
    val intent = resolveSystemCompass()
    if (intent == null) {
      promise.resolve(false)
      return
    }
    try {
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      reactApplicationContext.startActivity(intent)
      promise.resolve(true)
    } catch (_: Exception) {
      promise.resolve(false)
    }
  }

  private fun resolveSystemCompass(): Intent? {
    val manager = reactApplicationContext.packageManager ?: return null
    for (pkg in SYSTEM_COMPASS_PACKAGES) {
      val intent = try {
        manager.getLaunchIntentForPackage(pkg)
      } catch (_: Exception) {
        null
      }
      if (intent != null) return intent
    }
    return null
  }

  @ReactMethod
  fun addListener(@Suppress("UNUSED_PARAMETER") eventName: String) = Unit

  @ReactMethod
  fun removeListeners(@Suppress("UNUSED_PARAMETER") count: Int) = Unit

  override fun onSensorChanged(event: SensorEvent) {
    when (event.sensor.type) {
      Sensor.TYPE_ROTATION_VECTOR -> {
        SensorManager.getRotationMatrixFromVector(rotationMatrix, event.values)
        emitHeading()
      }
      Sensor.TYPE_ACCELEROMETER -> {
        System.arraycopy(event.values, 0, gravity, 0, 3)
        haveGravity = true
        if (haveGeomagnetic) emitFromRawPair()
      }
      Sensor.TYPE_MAGNETIC_FIELD -> {
        if (usingRotationVector) return
        System.arraycopy(event.values, 0, geomagnetic, 0, 3)
        haveGeomagnetic = true
        if (haveGravity) emitFromRawPair()
      }
      else -> Unit
    }
  }

  private fun emitFromRawPair() {
    if (!SensorManager.getRotationMatrix(rotationMatrix, null, gravity, geomagnetic)) return
    emitHeading()
  }

  private fun emitHeading() {
    val (axisX, axisY) = when (displayRotation()) {
      Surface.ROTATION_90 -> SensorManager.AXIS_Y to SensorManager.AXIS_MINUS_X
      Surface.ROTATION_180 -> SensorManager.AXIS_MINUS_X to SensorManager.AXIS_MINUS_Y
      Surface.ROTATION_270 -> SensorManager.AXIS_MINUS_Y to SensorManager.AXIS_X
      else -> SensorManager.AXIS_X to SensorManager.AXIS_Y
    }
    if (!SensorManager.remapCoordinateSystem(rotationMatrix, axisX, axisY, remapped)) return

    SensorManager.getOrientation(remapped, orientation)
    val magneticAzimuth = Math.toDegrees(orientation[0].toDouble())
    val pitchDeg = Math.toDegrees(orientation[1].toDouble())
    val rollDeg = Math.toDegrees(orientation[2].toDouble())
    val trueHeading = normalize(magneticAzimuth + declination)

    val payload = Arguments.createMap().apply {
      putDouble("heading", trueHeading)
      putDouble("accuracy", accuracyDegrees.toDouble())
      putDouble("pitch", pitchDeg)
      putDouble("roll", rollDeg)
    }
    reactApplicationContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      ?.emit("CompassHeading", payload)
  }

  private fun displayRotation(): Int {
    val activity = reactApplicationContext.currentActivity
    val display: Display? =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        activity?.display
          ?: (reactApplicationContext.getSystemService(Context.DISPLAY_SERVICE)
            as? DisplayManager)?.getDisplay(Display.DEFAULT_DISPLAY)
      } else {
        @Suppress("DEPRECATION")
        (activity?.windowManager
          ?: reactApplicationContext.getSystemService(Context.WINDOW_SERVICE)
            as? WindowManager)?.defaultDisplay
      }
    return display?.rotation ?: Surface.ROTATION_0
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
    if (sensor?.type != Sensor.TYPE_MAGNETIC_FIELD) return
    accuracyDegrees = when (accuracy) {
      SensorManager.SENSOR_STATUS_ACCURACY_HIGH -> 5
      SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM -> 15
      SensorManager.SENSOR_STATUS_ACCURACY_LOW -> 30
      else -> ACCURACY_UNRELIABLE
    }
  }

  override fun onCatalystInstanceDestroy() {
    stopUpdates()
  }

  override fun invalidate() {
    stopUpdates()
    super.invalidate()
  }

  private fun normalize(degrees: Double): Double {
    val d = degrees % 360.0
    return if (d < 0) d + 360.0 else d
  }

  private companion object {
    val SYSTEM_COMPASS_PACKAGES = listOf(
      "com.miui.compass",
      "com.huawei.compass",
      "com.coloros.compass2",
      "com.oneplus.compass",
      "com.vivo.compass",
      "com.sec.android.app.compass",
      "com.motorola.compass",
    )
    const val ACCURACY_UNKNOWN = 15
    const val ACCURACY_UNRELIABLE = -1
  }
}
