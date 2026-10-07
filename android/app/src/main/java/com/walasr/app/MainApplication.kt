package com.walasr.app

import android.app.Application
import android.content.res.Configuration
import android.graphics.Typeface
import android.util.Log

import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.ReactPackage
import com.facebook.react.ReactHost
import com.facebook.react.common.ReleaseLevel
import com.facebook.react.common.assets.ReactFontManager
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint

import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ExpoReactHostFactory

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    ExpoReactHostFactory.getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          add(com.walasr.app.compass.CompassPackage())
          add(com.walasr.app.widget.PrayerWidgetPackage())
          add(com.walasr.app.volume.VolumePackage())
          add(com.walasr.app.adhan.AdhanPlayerPackage())
          add(com.walasr.app.aod.AodPackage())
        }
    )
  }

  override fun onCreate() {
    super.onCreate()
    DefaultNewArchitectureEntryPoint.releaseLevel = try {
      ReleaseLevel.valueOf(BuildConfig.REACT_NATIVE_RELEASE_LEVEL.uppercase())
    } catch (e: IllegalArgumentException) {
      ReleaseLevel.STABLE
    }
    loadReactNative(this)
    ApplicationLifecycleDispatcher.onApplicationCreate(this)
    initOutfitFonts()
    com.walasr.app.widget.PrayerWidgetSyncManager.register(this)
  }

  private fun initOutfitFonts() {
    try {
      val fm = ReactFontManager.getInstance()
      val tfReg = Typeface.createFromAsset(assets, "fonts/Outfit_400Regular.ttf")
      val tfMed = Typeface.createFromAsset(assets, "fonts/Outfit_500Medium.ttf")
      val tfSemi = Typeface.createFromAsset(assets, "fonts/Outfit_600SemiBold.ttf")
      val tfBold = Typeface.createFromAsset(assets, "fonts/Outfit_700Bold.ttf")
      val tfExtra = Typeface.createFromAsset(assets, "fonts/Outfit_800ExtraBold.ttf")
      val tfBlack = Typeface.createFromAsset(assets, "fonts/Outfit_900Black.ttf")

      val fontMappings = mapOf(
        "Outfit" to tfReg,
        "Outfit-Regular" to tfReg,
        "Outfit_400Regular" to tfReg,
        "Outfit-Medium" to tfMed,
        "Outfit_500Medium" to tfMed,
        "Outfit-SemiBold" to tfSemi,
        "Outfit_600SemiBold" to tfSemi,
        "Outfit-Bold" to tfBold,
        "Outfit_700Bold" to tfBold,
        "Outfit-ExtraBold" to tfExtra,
        "Outfit_800ExtraBold" to tfExtra,
        "Outfit-Black" to tfBlack,
        "Outfit_900Black" to tfBlack
      )

      for ((name, tf) in fontMappings) {
        val boldVariant = if (name.contains("Regular") || name == "Outfit") tfBold else tf
        fm.setTypeface(name, Typeface.NORMAL, tf)
        fm.setTypeface(name, Typeface.BOLD, boldVariant)
        fm.setTypeface(name, Typeface.ITALIC, tf)
        fm.setTypeface(name, Typeface.BOLD_ITALIC, boldVariant)
        fm.addCustomFont(name, tf)
      }
      Log.d("MainApplication", "Outfit fonts initialized successfully")
    } catch (e: Exception) {
      Log.w("MainApplication", "Could not preload Outfit fonts from assets: " + e.message)
    }
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    ApplicationLifecycleDispatcher.onConfigurationChanged(this, newConfig)
  }
}
