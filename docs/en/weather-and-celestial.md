# Technical Documentation: Cloud Cover, Weather Data & Earth/Terminator View

This document describes the architecture, scientific data sources, numerical models, satellite feeds, astronomical algorithms, and source files that power **cloud cover**, **dynamic weather**, and Wal-Asr's **Earth and Terminator world map (XEphem)**.

---

## 1. Architecture Overview

Wal-Asr combines four data and computation paths:

1. A real-time global infrared satellite-imagery feed (NOAA/SSEC) for mapping planetary cloud systems.
2. A high-resolution, multi-model weather API (Open-Meteo) for numerical atmospheric estimates such as cloud cover, humidity, pressure, and wind.
3. A high-precision astronomical engine derived from **XEphem/libastro** and **astronomy-engine**, used to calculate the day/night terminator, subsolar point, sublunar point, and atmospheric refraction.
4. A physical atmospheric-optics model that simulates how clouds and aerosols affect the sky, twilight, and visibility of celestial objects in real time.

```text
                    ┌──────────────────────────────────────────────┐
                    │ NOAA / SSEC (RealEarth™ Global IR Composite) │
                    └──────────────────────┬───────────────────────┘
                                           │ Infrared PNG tile feed
                                           ▼
┌─────────────────────────┐       ┌───────────────────────────────────┐
│ Open-Meteo (ECMWF, GFS) │       │   XEphemEarthTerminatorCard.tsx   │
│  - cloud_cover (0-100%) │──────▶│   - Global world-map rendering    │
│  - low/mid/high layers  │       │   - Infrared satellite layer      │
│  - CAMS AOD & dust      │       │   - Day/night terminator curve    │
└────────────┬────────────┘       │   - Subsolar & sublunar points     │
             │                    └───────────────────────────────────┘
             ▼
┌─────────────────────────┐       ┌───────────────────────────────────┐
│ astronomyPhysics.ts     │──────▶│ DynamicBanner.tsx & WeatherCard   │
│  - Optical extinction   │       │  - Dynamic twilight sky           │
│  - Refraction & seeing  │       │  - Haze transparency and color    │
└─────────────────────────┘       └───────────────────────────────────┘
```

---

## 2. Global Satellite Cloud Imagery

### 2.1. Source and Scientific Partners

* **Issuing organizations**:
  - **NOAA** (*National Oceanic and Atmospheric Administration*, United States).
  - **SSEC** (*Space Science and Engineering Center*), University of Wisconsin–Madison.
  - Distribution platform: **RealEarth™** (`https://realearth.ssec.wisc.edu`).

### 2.2. Satellite Constellation

The cloud texture on the world map is not a static illustration. It is a continuously updated **Global IR Composite** mosaicking data from the global geostationary satellite constellation:

* **GOES-East (GOES-16)**: the Americas, Atlantic, and Caribbean.
* **GOES-West (GOES-18)**: the eastern Pacific and North America.
* **Meteosat (Meteosat-9 / Meteosat-10 / Meteosat-11)**: Europe, Africa, and the eastern Atlantic.
* **Himawari-9** (JMA/Japan): East Asia, Oceania, and the western Pacific.

### 2.3. Feed Technical Details

* **Radiometric channel**: 10.7 µm thermal infrared (long-wave window IR). This channel makes cloud systems visible **day and night**, without depending on reflected sunlight.
* **Format and projection**:
  - Source: RealEarth XYZ tiles in **spherical Mercator**; zoom level `z=0` is not used.
  - The `z=1` mosaic combines the four world tiles and places them in the two latitude bands covered by Mercator (`±85.05°`) on the equirectangular map.
  - Polar regions beyond `±85.05°` remain transparent.
* **Network endpoint used by the code**:
  ```
  https://realearth.ssec.wisc.edu/tiles/globalir/1/{x}/{y}.png
  ```
* **Rendering implementation**:
  - [`src/components/GlobalSatelliteCloudLayer.tsx`](../../src/components/GlobalSatelliteCloudLayer.tsx) combines the four tiles, applies opacity, and explicitly reports loading errors.
  - [`XEphemEarthTerminatorCard.tsx`](../../src/components/XEphemEarthTerminatorCard.tsx) and [`KaabaObservatoryCard.tsx`](../../src/components/KaabaObservatoryCard.tsx) use this shared layer:
  ```tsx
  {showClouds && <GlobalSatelliteCloudLayer />}
  ```

---

## 3. Numerical Cloud-Cover Data (Open-Meteo API)

### 3.1. Provider and Numerical Weather Prediction Models

The cloud-cover percentages displayed in the app (the `Clouds: X%` badge, weather card, and widgets) come from the Open-Meteo API (`https://api.open-meteo.com/v1/forecast`), which aggregates leading operational global weather models:

1. **ECMWF IFS** (*European Centre for Medium-Range Weather Forecasts*): approximately 9 km spatial resolution; a global reference model for humidity and multi-layer cloud profiles.
2. **GFS** (*Global Forecast System*, NOAA NCEP): approximately 13 km resolution.
3. **ICON** (*Deutscher Wetterdienst*, Germany): approximately 13 km global resolution, with high accuracy over Africa and Europe.

### 3.2. Retrieved Atmospheric Parameters

In [`src/lib/weatherService.ts`](../../src/lib/weatherService.ts), fields requested from the Open-Meteo forecast endpoint are model estimates, not weather-station observations:

```typescript
const atmosphericFields =
  'current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,' +
  'wind_speed_10m,wind_direction_10m,precipitation,rain,showers,surface_pressure,pressure_msl,' +
  'cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,' +
  'visibility,direct_normal_irradiance,diffuse_radiation,' +
  'dew_point_2m,soil_temperature_0cm,temperature_850hPa,temperature_500hPa,temperature_200hPa';
```

| API parameter | Meaning | Unit | Use in Wal-Asr |
| :--- | :--- | :---: | :--- |
| `cloud_cover` | Total cloud cover | % | Interactive `Clouds: X%` badge, home summary, widget |
| `cloud_cover_low` | Low clouds (stratus, cumulus, < 2 km) | % | Solar-extinction calculation, terminator opacity |
| `cloud_cover_mid` | Mid-level clouds (altocumulus, 2–6 km) | % | Light scattering, twilight attenuation |
| `cloud_cover_high` | High clouds (cirrus, > 6 km) | % | Lunar halo, dawn and sunset diffraction |
| `surface_pressure` | Estimated atmospheric pressure at the location | hPa | Atmospheric refraction and local-pressure display |
| `pressure_msl` | Estimated pressure reduced to mean sea level | hPa | Pressure indicator for comparing elevations; not, by itself, a synoptic analysis |
| `dew_point_2m` | Estimated dew-point temperature at 2 m | °C | Humidity accordion: condensation, mugginess, fog risk |
| `soil_temperature_0cm` | Modelled soil-surface temperature at 0 cm | °C | Humidity accordion: estimated thermal state of the ground; not a measurement of a specific road surface |
| `temperature_850hPa` | Temperature at approximately 1,500 m | °C | Atmosphere accordion: temperature near the base of low clouds (stratus) |
| `temperature_500hPa` | Temperature at approximately 5,500 m | °C | Atmosphere accordion: mid-tropospheric layer (altocumulus) |
| `temperature_200hPa` | Temperature at approximately 12,000 m (tropopause) | °C | Atmosphere accordion: ice cirrus and high-altitude turbulence |
| `aerosol_optical_depth` | Aerosol optical depth (CAMS) | dimensionless | Harmattan/Saharan-haze calculation in the sky |
| `dust` | Desert-dust concentration | µg/m³ | Atmospheric veil and stellar attenuation |

### 3.3. Weather and Astronomy Uses of the Thermal Parameters

1. **Dew point (`dew_point_2m`)**:
   - Estimates the temperature to which ambient air must cool for water vapour to condense into dew droplets or fog.
   - Unlike relative humidity, which varies considerably with the day's temperature, dew point indicates water-vapour content:
     - $< 10\ ^\circ\text{C}$: dry, clear air and optimal sky transparency.
     - $10 - 15\ ^\circ\text{C}$: ideal hygrothermal comfort.
     - $16 - 19\ ^\circ\text{C}$: slight feeling of mugginess.
     - $20 - 23\ ^\circ\text{C}$: heavy, uncomfortable, tropical-feeling air.
     - $\ge 24\ ^\circ\text{C}$: oppressive heat; bodily evaporation is impeded.
2. **Soil temperature (`soil_temperature_0cm`)**:
   - Estimates the temperature at the ground surface. It does not specifically measure asphalt and is not a ground-station observation.
3. **Vertical profile by pressure level (`850 hPa`, `500 hPa`, `200 hPa`)**:
   - `temperature_850hPa` (~1,500 m): detects nocturnal temperature inversions that trap haze and pollution.
   - `temperature_500hPa` (~5,500 m): reflects cold-air advection aloft that can favour convective instability.
   - `temperature_200hPa` (~12,000 m): monitors the tropopause (generally between $-50\ ^\circ\text{C}$ and $-60\ ^\circ\text{C}$), where cirrus ice crystals form.

---

## 4. Celestial Day/Night Terminator (XEphem/libastro Engine)

The terminator—the boundary between Earth's sunlit and night-time hemispheres—is calculated in exact spherical coordinates following the principles of the astronomical software **XEphem** (`earthmenu.c: e_issunlit`).

### 4.1. Subsolar Point

The terrestrial solar zenith is the geographic location where the Sun is exactly 90° above the local horizon:

* **Subsolar latitude**: $\delta_\odot$ (the Sun's geocentric declination, varying from $-23.44°$ to $+23.44°$).
* **Subsolar longitude**:
  $$\lambda_\odot = \alpha_\odot - \text{GMST}$$
  where $\alpha_\odot$ is the Sun's right ascension and $\text{GMST}$ is Greenwich Mean Sidereal Time.

### 4.2. Analytic Terminator Equation

For each longitude $\lambda \in [-180°, +180°]$, the terminator latitude $\phi$ satisfies the zero-solar-altitude relation ($h = 0°$):

$$\sin(h) = \sin(\phi)\sin(\delta_\odot) + \cos(\phi)\cos(\delta_\odot)\cos(\lambda - \lambda_\odot) = 0$$

This gives the exact terminator latitude:

$$\tan(\phi) = -\frac{\cos(\lambda - \lambda_\odot)}{\tan(\delta_\odot)}$$

In [`src/components/XEphemEarthTerminatorCard.tsx`](../../src/components/XEphemEarthTerminatorCard.tsx#L46-L86):

* The code calculates the standard geometric day/night boundary (`twilightOffsetDeg = 0`).
* It also calculates civil twilight (`twilightOffsetDeg = -6°`), producing a realistic penumbra gradient between full daylight and dark night.

---

## 5. Physical Use of Clouds in the App

Cloud-cover data are not passive numbers; they dynamically affect the interface:

1. **Dynamic sky banner ([`DynamicBanner.tsx`](../../src/components/DynamicBanner.tsx) and [`skyBodies.ts`](../../src/lib/skyBodies.ts))**:
   - **Real Harvard astronomical stars**: stellar extinction incorporates horizon air mass (`smoothstep(0.5, 3.5, st.alt)`) and continuous cloud attenuation:
     ```typescript
     const cloudDim = 1 - 0.35 * clamp(opt.cloudCoverPct / 100, 0, 1);
     const effectiveStarOp = starOpacity * horizonFade * cloudDim;
     ```
   - **Dynamic vector atmospheric layers**, generated as SVG:
     - Thin high cirrus (`high > 15 || effectiveCloud >= 20`).
     - Volumetric, double-shaded cumulus (`effectiveCloud >= 18`).
     - Continuous stratocumulus deck (`effectiveCloud >= 50`).
     - Aerosol veil and Harmattan haze darkened at night (`dust > 25 || aod > 0.25`).
     - Real precipitation (rain and mist slanted according to wind speed).
     - Dense fog banks (`visibilityM < 3000` or WMO 741/701).
   - Diffuse landscape and hill lighting is adjusted by overcast attenuation (`overcastDampen`).
2. **The Holy Kaaba Observatory ([`KaabaObservatoryCard.tsx`](../../src/components/KaabaObservatoryCard.tsx))**:
   - Assesses observing quality (astronomical seeing, refraction, and extinction) in real time in Mecca by querying current local weather through Open-Meteo.
3. **App UI and Android widgets ([`WeatherLottieIcon.tsx`](../../src/components/WeatherLottieIcon.tsx), [`prayer_widget_full.xml`](../../android/app/src/main/res/layout/prayer_widget_full.xml))**:
   - In the app: Meteocons Lottie vector animations optically calibrated to the pixel using `OPTICAL_SCALE`.
   - In Android widgets: high-fidelity weather icons (78 dp in the 4×4 Full widget), atmospheric-index indicators (humidity, wind, pressure, visibility, precipitation), and synchronized hourly forecasts.

---

## 6. Lifecycle, Refresh Frequency, and Cache

* **Active refresh**: a request every **15 minutes** while the app is continuously in use ([`App.tsx`, line 674](../../App.tsx#L674)).
* **Return to foreground**: automatic request when the app resumes after more than **10 minutes** in the background ([`App.tsx`, line 807](../../App.tsx#L807)).
* **Two-level cache**:
  - In memory: `memoryWeatherCache`.
  - Persistent: `AsyncStorage: WALASR_WEATHER_CACHE`.
  - Maximum retention: **12 hours** (`CACHE_MAX_AGE_MS = 12 * 3600 * 1000`).
  - Geographic tolerance radius: **~25 km** (`0.25°`).
* **Network resilience**: when offline, the app immediately recalculates the Sun, Moon, and terminator positions without blocking the interface, and applies the most recently saved satellite and weather data.

---

## 7. Source File References

| File | Role in the processing pipeline |
| :--- | :--- |
| [`src/components/XEphemEarthTerminatorCard.tsx`](../../src/components/XEphemEarthTerminatorCard.tsx) | SVG world-map rendering, RealEarth satellite layer, mathematical terminator calculation, and `Clouds: X%` badge. |
| [`src/lib/weatherService.ts`](../../src/lib/weatherService.ts) | Open-Meteo and CAMS Air Quality client; extracts `cloud_cover` and `cloud_cover_low/mid/high`; manages cache and fallback simulation. |
| [`src/lib/astronomyPhysics.ts`](../../src/lib/astronomyPhysics.ts) | Physical atmospheric model, visibility in metres, and light extinction. |
| [`src/lib/ephemeris.ts`](../../src/lib/ephemeris.ts) | Celestial-body positions, atmospheric seeing, and sky-clarity index. |
| [`src/components/WeatherCard.tsx`](../../src/components/WeatherCard.tsx) | Main weather screen, passes `weather.cloudCoverPct` to the terminator card, and displays hourly/7-day forecasts. |
| [`src/components/WeatherLottieIcon.tsx`](../../src/components/WeatherLottieIcon.tsx) | Meteocons vector icon component with adaptive optical calibration (`OPTICAL_SCALE`) for consistent perceived size across 43 conditions. |
| [`src/components/DynamicBanner.tsx`](../../src/components/DynamicBanner.tsx) | Dynamic sky-banner rendering modulated by cloud cover, aerosols, and celestial positions. |
| [`src/lib/skyBodies.ts`](../../src/lib/skyBodies.ts) | Vector calculations for Sun/Moon paths, oriented lunar phase, and real Harvard stars affected by clouds. |
| [`src/lib/tidesService.ts`](../../src/lib/tidesService.ts) | Semi-diurnal ocean-tide model and gravitational component aligned with lunar syzygy and the Hijri calendar. |
