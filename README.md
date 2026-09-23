# Wal-asr (وَالْعَصْرِ)

<div align="center">

![Wal-asr Banner](https://img.shields.io/badge/Wal--asr-%D9%88%D9%8E%D8%A7%D9%84%D8%B9%D9%8E%D8%B5%D9%92%D8%B1%D9%90-d4af37?style=for-the-badge)
[![React Native](https://img.shields.io/badge/React_Native-0.83-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo_SDK-55-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](LICENSE)

**Application mobile d'une précision astronomique absolue réunissant la Météo en temps réel, les Prières canoniques islamiques, les Éphémérides célestes et la Boussole de la Qibla.**

</div>

---

## 📖 À propos

Inspirée par la sourate éponyme *« Par le Temps »* (وَالْعَصْرِ), **Wal-asr** offre aux utilisateurs une conscience temporelle et spirituelle totale du cycle solaire et lunaire.

L'application réalise l'alignement parfait entre deux moteurs de pointe :
1. **Adhan-JS** (utilisé à 100% dans son intégralité) pour les calculs géométriques et religieux.
2. **Astronomy Engine** pour les éphémérides solaires, les trois crépuscules et les phases lunaires.

---

## 🔬 Alignement Astronomique Rigoureux

Toutes les heures de prière et les phénomènes célestes sont calculés selon des formules trigonométriques sphériques rigoureusement alignées :

| Événement Céleste | Algorithme Astronomy Engine | Correspondance Religieuse Adhan-JS | Élévation / Condition Solaire |
| :--- | :--- | :--- | :--- |
| **Aube Astronomique** | `SearchAltitude(Sun, -18°)` | **Prière du Fajr** (MWL 18°) | Premier blanchiment de l'horizon (-18°) |
| **Aube Nautique** | `SearchAltitude(Sun, -12°)` | *Crépuscule nautique* | Étoiles visibles / navigation (-12°) |
| **Aube Civile** | `SearchAltitude(Sun, -6°)` | *Crépuscule civil* | Clarté suffisante à l'œil nu (-6°) |
| **Lever du Soleil** | `SearchRiseSet(Sun, +1)` | **Chourouq (Sunrise)** | Réfraction atmosphérique (-0.833°) |
| **Midi Solaire (Zénith)** | `SearchHourAngle(Sun, 0)` | **Prière du Dhouhr** | Passage au méridien local + 1 min |
| **Après-midi** | Trigonométrie de l'ombre | **Prière du Asr** | Ombre = 1x (Standard) ou 2x (Hanafi) |
| **Coucher du Soleil** | `SearchRiseSet(Sun, -1)` | **Prière du Maghrib** | Disparition du disque solaire (-0.833°) |
| **Crépuscule 17° / 18°** | `SearchAltitude(Sun, -17°/-18°)` | **Prière de l'Icha** | Nuit noire / disparition crépuscule |
| **Tiers de Nuit (Sunnah)** | Calcul de l'intervalle Maghrib-Fajr | **Nisf al-Layl & Tahajjud** | Milieu et dernier tiers de la nuit |

---

## ✨ Fonctionnalités Clés

### 🕌 1. Horaires de Prière & Compte à Rebours Dynamique
- Calcul exact des 5 prières (*Fajr*, *Dhouhr*, *Asr*, *Maghrib*, *Icha*) et du lever (*Chourouq*).
- Compte à rebours dynamique jusqu'au prochain Adhan avec jauge de progression en pourcentage.
- Mise en surbrillance automatique de la prière courante avec bordure émeraude.

### 🌙 2. Nuit Céleste & Sunnah
### 🎬 4. Configuration Visuelle & Icônes Animées Fidèles à YO
L'application embarque la configuration complète issue de la modale météo de YO :
- **`WeatherLottieIcon`** : Mappage officiel des 43 animations Meteocons (style fill) avec gestion stricte jour/nuit selon la spécification Google Weather (`icons.json`).
- **`AstroLottie`** : Animations vectorielles dédiées aux jalons solaires et lunaires (`sunrise`, `sunrise-dark`, `sunset`, `sunset-dark`, `clear-day` pour le zénith, `moonrise`, `moonset`).
- **`MoonPhaseIcon`** : Tracé SVG géométrique dynamique en temps réel calculant l'arc exact du terminateur lunaire selon l'angle d'élongation astronomique (`phaseAngle`).

- Calcul en temps réel de **Nisf al-Layl** (moitié de la nuit).
- Calcul de **Thuluth al-Layl al-Akhir** (dernier tiers de la nuit pour *Tahajjud* et invocations).
- Âge de la Lune en jours, pourcentage d'illumination et nom de la phase.
- Date hégirienne Umm Al-Qura en français et arabe.

### 🧭 3. Boussole Qibla Interactive
- Calcul mathématique de l'azimut orthodromique vers la **Kaaba** à La Mecque.
- Cadran dynamique alimenté par le magnétomètre et gyroscope de l'appareil (`expo-sensors`).

### ☀️ 4. Éphémérides Célestes & Les 3 Crépuscules
- Durée totale du jour (*Daylight hours*).
- Aube et crépuscule civils (-6°), nautiques (-12°), et astronomiques (-18°).
- Heure de la *Golden Hour* et midi solaire (zénith).

### 🎨 5. Thème Dynamique (Dark / Light / Auto)
- **Mode Sombre (Céleste)** : Palette sombre haut de gamme aux tons nuit profonde (`#0A0E17`), or impérial (`#F59E0B`), cyan et émeraude.
- **Mode Clair (Jour)** : Palette immaculée et lumineuse, idéale pour la lisibilité en plein soleil.
- **Mode Automatique (Système)** : Bascule dynamique synchronisée avec le thème de l'appareil (sombre la nuit, clair le jour).
- **Prise en charge avancée des encoches (Notch / Poinçon caméra)** : Marges d'en-tête adaptatives (`useSafeAreaInsets`) assurant un espacement aéré sous la barre d'état et les notifications système.

### 🌦️ 6. Météo Google Weather & Lottie Meteocons
- **43 animations vectorielles Lottie** officielles de Meteocons.
- Correspondance stricte jour/nuit calquée sur le standard officiel Google Weather `icons.json`.
- Prévisions horaires détaillées sur **24 heures** avec slider horizontal.

### ⚙️ 7. Paramètres & Personnalisation (Adhan-JS à 100%)
- **Localisation** : Mode GPS automatique par satellite ou catalogue mondial de **40+ villes** avec recherche instantanée.
- **Méthodes de calcul astronomique** : *Ligue Islamique Mondiale (MWL)*, *Oumm al-Qura*, *Égypte*, *ISNA*, *Diyanet Turquie*, *Comité d'observation lunaire*, *Dubaï*, *Qatar*, *Koweït*, *Singapour*.
- **Jurisprudence Asr (Madhab)** : *Standard (Chaféite, Malikite, Hanbalite)* vs *Hanafite*.
- **Hautes Latitudes (`HighLatitudeRule`)** : *Milieu de nuit*, *1/7ème de nuit*, ou *Angle de crépuscule* pour les pays nordiques en été.
- **Régions Polaires (`PolarCircleResolution`)** : *Aqrab Balad* (ville la plus proche) ou *Aqrab Yaum* (jour le plus proche) pour le soleil de minuit.
- **Calibrage minute par minute** : Ajustement personnalisé (+/- 30 min) pour synchronisation mosquée.
- **Alertes sonores Adhan** : Toggles par prière avec choix de voix (*La Mecque, Médine, Al-Quds, Takbeer court, Bip*).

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
│   │   ├── SettingsModal.tsx  # Modalité complète des réglages (Adhan 100%)
│   │   ├── WeatherCard.tsx    # Météo actuelle + slider horaire 24h
│   │   └── WeatherLottie.tsx  # Lecteur Lottie pour les 28 conditions météo
│   ├── lib/
│   │   ├── adhan/             # Moteur mathématique et astronomique Adhan complet (20 modules)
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

```bash
# 1. Cloner le projet
git clone https://github.com/Jamarwan/wal-asr.git
cd wal-asr

# 2. Installer les dépendances
npm install --legacy-peer-deps

# 3. Lancer en mode développement
npx expo start

# 4. Compiler et installer sur votre téléphone Android connecté
npx expo run:android
```

---

## 📄 Licence

Ce projet est sous licence MIT.
