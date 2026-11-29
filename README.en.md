<div align="center">

<img src="assets/01_walasr.png" width="112" alt="Wal-Asr app icon" />
<br><br>
<img src="assets/walasr-logo-petrol-header.png" width="320" alt="Wal-Asr petrol-blue logo" />

**An Islamic companion bringing together prayer times, reading the Holy Quran, and tools for exploring the sky, with the fiqh rules and Quranic references that underpin them.**

[![Android](https://img.shields.io/badge/Android-APK-3DDC84?logo=android&logoColor=white)](https://github.com/Jamarwan/wal-asr/releases/latest)
[![React Native](https://img.shields.io/badge/React_Native-0.83-61DAFB?logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo_SDK-55-000020?logo=expo&logoColor=white)](https://expo.dev/)
[![License](https://img.shields.io/badge/License-GPLv3-0F4D44)](LICENSE.md)

[Download the APK](https://github.com/Jamarwan/wal-asr/releases/latest/download/walasr.apk) ·
[All releases](https://github.com/Jamarwan/wal-asr/releases) ·
[Website](https://wal-asr-site.vercel.app/) ·
[Français](README.md) · [العربية](README.ar.md)

<a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22com.walasr.app%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2FJamarwan%2Fwal-asr%22%2C%22author%22%3A%22Jamarwan%22%2C%22name%22%3A%22Wal-Asr%22%7D"><img src="assets/badges/obtainium.png" height="38" alt="Install Wal-Asr with Obtainium" /></a>

</div>

---

## About

Wal-Asr is an Android app available in French, English, and Arabic. It brings together practical tools for prayer and reading the Holy Quran with astronomical and weather information. The interface supports light and dark themes, as well as right-to-left layout.

## Features

- **Prayer times**: multiple calculation methods, Asr madhhab selection, high-latitude and polar-region rules, and per-prayer adjustments.
- **Qibla**: WGS 84 geodesic bearing to the Kaaba, with a compass that uses the device sensors when available.
- **Holy Quran**: all 114 surahs, reading progress, bookmarks, khatmah tracking, tafsir, and audio recitations. The reciter catalog includes both Hafs and Warsh readings.
- **Hijri calendar**: dates and related Islamic calendar tools.
- **Astronomy tools**: Sun and Moon positions and ephemerides, atmospheric refraction, observing conditions, lunar phases, and tools related to Ta'āmud (the Sun passing over the Kaaba at zenith).
- **Crescent observation**: reports detailing lunar geometry and visibility criteria.
- **Weather and environment**: current conditions and forecasts, temperatures in °C or °F, online satellite imagery, and tide estimates.
- **Zakat al-Maal**: a calculator using online gold, silver, and exchange rates.
- **Reminders and night display**: prayer notifications, an always-on display (AOD), and eight native Android widgets.
- **Personalization**: French, English, and Arabic, with theme and display options.

## Calculation detail and learning

- **Configurable assumptions**: prayer calculation method, Asr madhhab, high-latitude rules, polar-region handling, and individual prayer adjustments let users account for different conventions. These choices can produce different times; select the settings that match your local references.
- **Astronomical models made explicit**: the tools include Bennett's (1982) atmospheric-refraction model and the Kasten–Young (1989) optical-airmass model. Qibla uses a WGS 84 geodesic bearing to the Kaaba coordinates.
- **A traceable crescent estimate**: reports show values such as conjunction, lunar age, altitude, elongation, and the interval between moonset and sunset, alongside the Danjon criterion and Odeh's (2004) visibility zone. This is an astronomical estimate, not confirmation of a visual sighting.
- **Explanations, not just results**: Astronomy–Fiqh concordance views compare the selected method, astronomical parameters, and calculated prayer times to help explain why results differ. Further studies and guides are linked below.

## Screenshots

<div align="center">

| Home | Prayer times | Calendar | Weather |
| :---: | :---: | :---: | :---: |
| <img src="assets/screenshots/sc_en/sc_1.png" width="180" alt="Home screen" /> | <img src="assets/screenshots/sc_en/sc_2.png" width="180" alt="Prayer times" /> | <img src="assets/screenshots/sc_en/sc_3.png" width="180" alt="Hijri calendar" /> | <img src="assets/screenshots/sc_en/sc_4.png" width="180" alt="Weather" /> |

| Holy Quran | Bordeaux theme | Coffee theme | Dark mode |
| :---: | :---: | :---: | :---: |
| <img src="assets/screenshots/sc_en/sc_5.png" width="180" alt="Holy Quran reader" /> | <img src="assets/screenshots/sc_en/sc_6.png" width="180" alt="Bordeaux theme" /> | <img src="assets/screenshots/sc_en/sc_7.png" width="180" alt="Coffee theme" /> | <img src="assets/screenshots/sc_en/sc_8.png" width="180" alt="Dark mode" /> |

</div>

### Always-on display (AOD)

<table width="100%">
  <tr>
    <td width="60%" valign="middle">
      <p>The AOD brings together the clock, next prayer, and celestial information in a dimmed display. It also offers low-brightness modes and periodically shifts the content to help reduce screen burn-in.</p>
    </td>
    <td width="40%" align="center" valign="middle">
      <img src="assets/screenshots/AOD/aod_1_en.png" width="240" alt="Wal-Asr always-on display" />
    </td>
  </tr>
</table>

### Android widgets

The eight widgets come in several layouts for prayer times and the next prayer, the Hijri date, a verse, and dashboard or celestial information. Their update schedule is subject to Android background execution and battery-optimization policies.

<div align="center">
<img src="assets/screenshots/widgets/w_en/sc_1_1.png" width="190" alt="Dashboard widget" />
<img src="assets/screenshots/widgets/w_en/sc_1_2.png" width="190" alt="Preview of several Android widgets" />
<img src="assets/screenshots/widgets/w_en/sc_1_3.png" width="190" alt="Prayer times and weather widget" />
<img src="assets/screenshots/widgets/w_en/sc_1_4.png" width="190" alt="Weather and next prayer widget" />
</div>

## Data and connectivity

Prayer times and several astronomical calculations are performed on the device. Weather and forecasts use Open-Meteo; place search, satellite imagery, rates used by the zakat calculator, and audio recitations may rely on third-party online services. Those features are therefore not all available offline. Displayed data depends on its sources and models; check the calculation method and local references that are appropriate for you.

## Project structure

```text
App.tsx                         Application entry point and composition
src/
  components/                   Screens, cards, and UI components
  lib/                          Domain services, calculations, weather, astronomy
  quran/                        Catalog, reader, audio, and tafsir
  notifications/                Prayer notifications and reminders
  widget/                       Widget data synchronization
  native/                       Bridges to native modules
  theme/                        Themes and visual system
android/                        Android app and native Kotlin widgets
assets/                         Artwork, fonts, and visual resources
scripts/                        Generation, verification, and maintenance tasks
docs/                           Multilingual documents and guides
```

## Development

**Requirements:** Node.js, npm, and Android Studio with the Android SDK configured to run or build the app.

```bash
npm ci
npm run typecheck
npm run verify:quran
npx expo run:android
```

Widgets and Android integrations include native code, so a full Android build requires a configured Android development environment. Additional scripts are listed in [package.json](package.json).

## Documents and contributing

- [Code of Conduct](CODE_OF_CONDUCT.md)
- **Technical documentation**
  - [Weather, cloud cover, and Earth/Terminator map](docs/en/weather-and-celestial.md)
  - [Prayer times and calendars](docs/en/prayer-times-and-calendars.md)
- [Research documents in French](docs/fr/pdf/)
- [Research documents in English](docs/en/pdf/)
- [Research documents in Arabic](docs/ar/pdf/)

## License

The source code is distributed under the **GNU GPLv3**. See [LICENSE.md](LICENSE.md) for the full terms. The Wal-Asr brand and certain visual identity assets are excluded from that license; their status is described in the same document.
