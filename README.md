# Wal-asr (وَالْعَصْرِ)

<div align="center">

![Wal-asr Banner](https://img.shields.io/badge/Wal--asr-%D9%88%D9%8E%D8%A7%D9%84%D8%B9%D9%8E%D8%B5%D9%92%D8%B1%D9%90-d4af37?style=for-the-badge)
[![React Native](https://img.shields.io/badge/React_Native-0.83-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo_SDK-55-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](LICENSE)

**Application mobile d'une précision astronomique réunissant la Météo en temps réel, les Prières canoniques islamiques, les Éphémérides célestes et la Boussole de la Qibla.**

</div>

---

## 📖 À propos

Inspirée par la sourate éponyme *« Par le Temps »* (وَالْعَصْرِ), **Wal-asr** est conçue pour offrir aux utilisateurs une conscience temporelle et spirituelle absolue du cycle de la journée et de la nuit.

L'application combine la précision des calculs astronomiques d'**Adhan-JS** et d'**Astronomy Engine**, la beauté visuelle des animations vectorielles **Meteocons Lottie** alignées sur le standard **Google Weather**, et une ergonomie sombre et luxueuse aux accents or et célestes.

---

## ✨ Fonctionnalités Clés

### 🕌 1. Horaires de Prière & Compte à Rebours
- **Calcul exact des 5 prières canoniques** : *Fajr*, *Dhuhr*, *Asr*, *Maghrib*, *Isha* ainsi que le lever du Soleil (*Shurooq*).
- **Compte à rebours dynamique** en temps réel jusqu'au prochain Adhan avec calcul du pourcentage d'intervalle écoulé.
- **Tiers de la nuit selon la Sunnah** :
  - *Nisf al-Layl* (Milieu de la nuit).
  - *Thuluth al-Layl al-Akhir* (Dernier tiers de la nuit pour la prière de *Tahajjud* et l'invocation).
- **Calendrier Hégirien Umm Al-Qura** : Conversion astronomique précise affichée en français et en arabe.

### 🧭 2. Boussole Qibla Interactive
- Calcul mathématique en temps réel de l'azimut orthodromique vers la **Kaaba** (*Al-Masjid Al-Haram* à La Mecque).
- Cadran dynamique alimenté par le magnétomètre et le gyroscope de l'appareil (`expo-sensors`).

### ☀️ 3. Éphémérides Célestes & Les 3 Crépuscules
- **Les 3 crépuscules et aubes** calculés selon l'élévation exacte du Soleil :
  - *Aube & Crépuscule civil* (-6°).
  - *Aube & Crépuscule nautique* (-12°).
  - *Aube & Crépuscule astronomique* (-18°).
- Heure de la *Golden Hour* (heure dorée), du midi solaire (zénith) et de la durée totale du jour.

### 🌙 4. Cycle & Phases de la Lune
- Âge de la Lune en jours et pourcentage précis d'illumination.
- Nom scientifique de la phase courante (*Nouvelle lune*, *Premier croissant*, *Gibbeuse croissante*, *Pleine lune*, etc.).

### 🌦️ 5. Météo Google Weather & Lottie Animations
- Intégration de **43 animations vectorielles Lottie Meteocons** officielles embarquées localement.
- Correspondance jour/nuit stricte calquée sur la spécification officielle `icons.json` de Google Weather.
- Prévisions horaires détaillées sur **24h** avec défilement horizontal fluide.

### ⚙️ 6. Écran de Réglages & Personnalisation
- **Localisation** :
  - Mode GPS automatique (satellite).
  - Catalogue embarqué de plus de **40 villes mondiales majeures** (*Makkah, Médine, Al-Quds, Casablanca, Alger, Tunis, Dakar, Paris, Lyon, Marseille, Montréal, New York, Istanbul, Dubaï...*) avec recherche instantanée.
- **Méthodes de calcul astronomique** :
  - *Ligue Islamique Mondiale (MWL)* (standard France et Europe).
  - *Oumm al-Qura (La Mecque)*.
  - *Autorité Générale Égyptienne*.
  - *ISNA (Amérique du Nord)*.
  - *Diyanet (Turquie)*, *Dubaï*, *Qatar*, *Koweït*, etc.
- **Jurisprudence pour le Asr** : *Standard (Chaféite, Malikite, Hanbalite)* vs *Hanafite*.
- **Calibrage des minutes (+/- 30 min)** : Ajustement précis pour concorder à la seconde près avec l'horloge de votre mosquée locale.
- **Adhan & Alertes sonores** : Activation individuelle par prière et choix de la voix (*La Mecque, Médine, Al-Quds, Takbeer court, Bip discret*).

---

## 📁 Architecture du Projet

```
wal-asr/
├── android/                   # Projet natif Android (Expo Prebuild)
├── assets/
│   └── weather-lottie/        # 43 animations Meteocons Lottie officielles
├── src/
│   ├── components/
│   │   ├── EphemerisCard.tsx  # Carte des éphémérides et des 3 crépuscules
│   │   ├── MoonCard.tsx       # Phase lunaire, illumination & tiers de nuit
│   │   ├── PrayerHeroCard.tsx # Hero carte: Prochaine prière, compte à rebours & date
│   │   ├── PrayerTimesList.tsx# Liste des 6 horaires avec badge actif
│   │   ├── QiblaCompass.tsx   # Boussole animée vers la Qibla
│   │   ├── SettingsModal.tsx  # Modalité des réglages complets
│   │   ├── WeatherCard.tsx    # Météo actuelle + slider horaire 24h
│   │   └── WeatherLottie.tsx  # Lecteur Lottie pour les 28 conditions météo
│   ├── lib/
│   │   ├── adhan/             # Moteur mathématique et astronomique Adhan complet
│   │   ├── ephemeris.ts       # Calculateur solaire & crépuscules (astronomy-engine)
│   │   ├── hijri.ts           # Moteur astronomique de date hégirienne
│   │   ├── prayerService.ts   # Service unifié de prière, compte à rebours & qibla
│   │   ├── settingsService.ts # Service des réglages et catalogue des 40+ villes
│   │   └── weatherService.ts  # Service météo Open-Meteo & correspondance Lottie
│   └── theme/
│       └── colors.ts          # Thème sombre: or (#F59E0B), nuit (#0A0E17), cyan & émeraude
├── App.tsx                    # Écran principal avec onglets et navigation
├── app.json                   # Configuration Expo & package com.walasr.app
├── babel.config.js            # Configuration Babel
├── metro.config.js            # Configuration Metro bundler
└── package.json               # Expo SDK 55, React 19, React Native 0.83, Lottie
```

---

## 🚀 Installation & Démarrage

### Prérequis
- [Node.js](https://nodejs.org/) (version 18 ou supérieure)
- [Android Studio](https://developer.android.com/studio) et le SDK Android (pour exécuter sur appareil ou émulateur)

### 1. Cloner le dépôt
```bash
git clone https://github.com/Jamarwan/wal-asr.git
cd wal-asr
```

### 2. Installer les dépendances
```bash
npm install --legacy-peer-deps
```

### 3. Lancer en mode développement
```bash
npx expo start
```

### 4. Compiler et exécuter directement sur Android
```bash
npx expo run:android
```

---

## 🛠️ Stack Technique

- **Framework** : [React Native](https://reactnative.dev/) (v0.83) via [Expo SDK 55](https://expo.dev/)
- **Langage** : [TypeScript](https://www.typescriptlang.org/)
- **Calculs Islamiques** : [Adhan-JS](https://github.com/batoulapps/adhan-js)
- **Calculs Astronomiques** : [Astronomy Engine](https://github.com/cosinekitty/astronomy)
- **Animations Météo** : [Meteocons](https://bas.dev/work/meteocons) via [lottie-react-native](https://github.com/lottie-react-native/lottie-react-native)
- **Capteurs Mobiles** : [expo-sensors](https://docs.expo.dev/versions/latest/sdk/sensors/) & [expo-location](https://docs.expo.dev/versions/latest/sdk/location/)

---

## 📄 Licence

Ce projet est sous licence MIT.
