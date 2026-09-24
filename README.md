# Wal-Asr (وَالْعَصْرِ)

<div align="center">

![Wal-Asr Badge](https://img.shields.io/badge/Wal--Asr-%D9%88%D9%8E%D8%A7%D9%84%D8%B9%D9%8E%D8%B5%D9%92%D8%B1%D9%90-0F4D44?style=for-the-badge)
[![React Native](https://img.shields.io/badge/React_Native-0.83-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo_SDK-55-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-0F4D44.svg?style=for-the-badge)](LICENSE)

**Application mobile d'une précision astronomique millimétrique réunissant les Prières canoniques, le Saint Coran avec récitation audio, les Widgets Android, les Éphémérides célestes, la Boussole Qibla gyroscopique et la Météo en temps réel.**

[Fonctionnalités](#-fonctionnalités-majeures) • [Saint Coran](#-module-saint-coran-complet) • [Widgets Android](#-widgets-écran-daccueil-android) • [Architecture](#-architecture-du-projet) • [Design System](#-charte-graphique--design-system) • [Commandes](#-scripts-et-outils)

</div>

---

## 📖 À propos

Inspirée par la noble sourate éponyme *« Par le Temps »* (وَالْعَصْرِ), **Wal-Asr** réconcilie la rigueur astronomique la plus exigeante et l'élégance d'une interface mobile contemporaine.

Conçue dans un esprit d'autonomie et de pureté, l'application fonctionne de manière **100% autonome et hors-ligne** pour tous ses calculs de prières et de mécanique céleste, **sans publicité, sans tracking invasif et sans clé d'API payante**.

---

## ✨ Fonctionnalités Majeures

### 🕌 1. Horaires de Prière & Précision Astronomique
- **Moteur de calcul local** : Port TypeScript pur d'`adhan-js` exécutant tous les calculs astronomiques en local sur l'appareil.
- **Prières canoniques & Sunnah** : Fajr, Shourouq (lever du soleil), Dhuhr, Asr, Maghrib, Isha, ainsi que le milieu de la nuit et le dernier tiers (Tahajjud).
- **Méthodes de calcul internationales reconnues** :
  - Ligue Islamique Mondiale (MWL)
  - Umm Al-Qura (La Mecque)
  - Autorité Générale Égyptienne de l'Arpentage (EGAS)
  - Union des Organisations Islamiques de France (UOIF / 12°, 15°, 18°)
  - Présidence des Affaires Religieuses de Turquie (Diyanet)
  - Société Islamique d'Amérique du Nord (ISNA)
  - Université des Sciences Islamiques de Karachi
  - Institut de Géophysique de Téhéran, conventions du Golfe, etc.
- **Écoles juridiques (Madhhab pour l'Asr)** : Standard (Shafi'i, Maliki, Hanbali - ombre égale à 1) ou Hanafi (ombre égale à 2).
- **Compte à rebours dynamique** vers la prochaine prière et barre de progression temporelle interactive.

### 🔄 2. Synchronisation & Vérification AlAdhan
- Carte interactive intégrée (**AlAdhanPrayerVerificationCard**) permettant de comparer instantanément les calculs astronomiques locaux avec l'API officielle AlAdhan.
- Affichage des concordances et écarts minute par minute.
- Réconciliation intelligente et application d'ajustements fins au besoin.

### 📖 3. Module Saint Coran Complet (القرآن الكريم)
- **114 sourates complètes intégrées en local** (6 236 versets) dans `assets/quran/surahs/`.
- **Texte arabe Uthmanique pur**, préservé sans altération.
- **Traduction française par défaut** : Texte intégral du Pr. Muhammad Hamidullah vérifié verset par verset.
- **Traduction anglaise alternative** : Sahih International disponible en bascule instantanée.
- **Catalogue mondial de récitateurs de renom** :
  - Mishary Rashid Alafasy (مشاري راشد العفاسي)
  - Abdul Basit Abdul Samad (عبد الباسط عبد الصمد - Murattal & Mujawwad)
  - Mahmoud Khalil Al-Husary (محمود خليل الحصري)
  - Saad Al-Ghamdi (سعد الغامدي)
  - Maher Al-Muaiqly (ماهر المعيقلي)
  - Abu Bakr Al-Shatri (أبو بكر الشاطري)
- **Streaming audio haute fidélité (`expo-audio`)** avec lecture continue verset par verset ou sourate entière.
- **Mini-lecteur audio persistant (`QuranMiniPlayer`)** flottant au bas de l'écran avec reprise, pause, pistes suivante/précédente et fermeture.
- **Modale de lecture immersive (`QuranModal`)** avec bascule de vue (arabe, traduction, phonétique), sélecteur de sourate (`SurahPickerModal`) et sélecteur de récitateur (`ReciterPickerModal`).

### 📱 4. Widgets Écran d'Accueil Android (Home Screen)
- Intégration native de widgets Android sous la charte **Émeraude & Anthracite** :
  - **Widget Standard (4x2)** : Prochaine prière en grand format avec compte à rebours, tableau complet des 5 prières du jour, date grégorienne et date hégirienne.
  - **Widget Compact (2x2)** : Vue essentielle de la prière imminente et de son horaire.
  - **Widget Hijri** : Calendrier islamique avec synchronisation automatique.
- Service de mise à jour instantanée (`syncPrayerWidget`) synchronisant les données du widget à chaque recalcul.

### 🔔 5. Notifications & Adhan Haute Priorité
- Gestionnaire de notifications propulsé par **Notifee** (`@notifee/react-native`).
- Canaux Android dédiés avec priorité maximale (`HIGH_IMPORTANCE`), réveil de l'écran et sonnerie d'Adhan personnalisée.
- Catégories de notifications iOS compatibles.
- Rappels configurables avant la prière et à l'heure exacte de l'Adhan.

### 🧭 6. Boussole Qibla Gyroscopique
- Détection magnétique et gyroscopique temps réel via les capteurs matériels (`expo-sensors`).
- Calcul trigonométrique orthodromique précis de la direction de la Kaaba (La Mecque).
- Retours haptiques (`expo-haptics`) et feedback visuel dès que l'alignement avec la Qibla est atteint.

### ☀️🌙 7. Éphémérides & Mécanique Céleste
- Calculs astronomiques géocentriques propulsés par **astronomy-engine** :
  - Course du soleil : Lever, zénith, coucher, durée d'ensoleillement et crépuscules (civil, nautique, astronomique).
  - Phases de la lune : Âge lunaire, pourcentage d'illumination, calcul dynamique du terminateur SVG (`MoonPhaseIcon`) et prévision de la prochaine phase.
  - Calendrier Hégirien / Umm Al-Qura complet avec ajustement astronomique ou manuel (+/- jours).

### 🌤️ 8. Météo Précise & Animations Lottie
- Météo en direct et prévisions horaires 24h via l'API ouverte **Open-Meteo** (haute précision WMO, 0 clé requise).
- 43 animations vectorielles Lottie fluides de la collection **Meteocons** adaptées à l'heure du jour et de la nuit.

---

## 🎨 Charte Graphique & Design System

Wal-asr s'appuie sur une identité visuelle signature alliant spiritualité, contraste noble et pureté :

| Token | Couleur | Description |
| :--- | :--- | :--- |
| **Emerald Primary** | `#0F4D44` | Vert émeraude profond, identité majeure de Wal-asr et Mihrab |
| **Emerald Light** | `#46A081` | Vert émeraude lumineux pour contrastes et éléments actifs |
| **Emerald Tint** | `#13382C` | Fond d'accent doux pour conteneurs et badges |
| **Anthracite Background** | `#2C3437` | Gris anthracite noble texturé pour cartes et widgets |
| **Warm Paper (Clair)** | `#FAF7F2` | Parchemin chaud naturel pour le mode jour |
| **Cream Text** | `#F2E7D2` | Crème délicat pour la lisibilité typographique optimale |
| **Celestial Gold** | `#F59E0B` | Or céleste pour les comptes à rebours et états d'alerte |

### 🖼️ Privilège Vectoriel SVG pour le Splash Screen
Le splash screen (`MihrabSplashScreen.tsx`) utilise les vecteurs SVG inlinés (`src/assets/mihrabSvg.ts`), garantissant un affichage parfaitement net, sans perte de résolution ni pixellisation, quelle que soit la densité d'écran de l'appareil.

### 📱 Icônes Adaptatives & Multiplateformes
- **Android** : Icônes WebP matricielles (mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi) et icône adaptative vectorielle moderne `mipmap-anydpi-v26` (`ic_launcher.xml` avec fond `#0F4D44`).
- **iOS** : Ensemble d'icônes complet généré dans `assets/ios/AppIcon.appiconset/` avec son fichier officiel `Contents.json`.
- **Notifications** : Icône monochrome blanche transparente (`ic_stat_mihrab_notification.png`) optimisée pour la barre d'état Android.

---

## 📁 Architecture du Projet

```text
wal-asr/
├── android/                         # Configuration et code natif Android
│   └── app/src/main/
│       ├── java/.../widget/         # Providers et récepteurs des widgets Android
│       └── res/                     # Mipmaps WebP, drawables et layouts de widgets
├── assets/                          # Ressources statiques de l'application
│   ├── 01_mihrab.png / .svg         # Visuels maîtres de l'application
│   ├── adaptive-icon.png            # Icône adaptative Expo / Android
│   ├── mihrab_splash.png            # Visuel de démarrage
│   ├── notification-icon.png        # Icône de notification système
│   ├── ios/AppIcon.appiconset/      # Jeu d'icônes officielles iOS
│   ├── quran/surahs/                # 114 fichiers JSON du Coran (Arabe, FR, EN)
│   └── weather-lottie/              # 43 animations vectorielles Meteocons
├── branding/                        # Fichiers sources haute résolution maîtres
├── scripts/                         # Outils de maintenance et génération automatisée
│   ├── sync-app-icons.mjs           # Synchronisation des icônes Android/iOS et SVG
│   ├── verify-quran.mjs             # Vérification d'intégrité des 114 sourates
│   └── patches/                     # Scripts d'automatisation et correctifs historiques
├── src/                             # Code source TypeScript de l'application
│   ├── assets/                      # Exports vectoriels SVG inlinés (mihrabSvg.ts)
│   ├── components/                  # Composants visuels React Native
│   │   ├── quran/                   # Composants du Coran (lecteur, modales, versets)
│   │   ├── compass/                 # Composants visuels de la boussole Qibla
│   │   ├── AlAdhanPrayerVerificationCard.tsx  # Comparateur et vérification AlAdhan
│   │   ├── MihrabSplashScreen.tsx   # Écran de démarrage vectoriel SVG
│   │   ├── PrayerHeroCard.tsx       # Carte principale de prière imminente
│   │   ├── PrayerTimesList.tsx      # Liste détaillée des horaires du jour
│   │   ├── QiblaCompass.tsx         # Boussole interactive
│   │   ├── WeatherCard.tsx          # Carte météo 24h avec animations Lottie
│   │   ├── MoonCard.tsx / MoonDetailView.tsx # Phases et détails lunaires
│   │   ├── SunDetailView.tsx        # Trajectoire solaire et éphémérides
│   │   └── SettingsModal.tsx        # Modalité des paramètres complets
│   ├── hooks/                       # Hooks personnalisés (prières, météo, capteurs)
│   ├── lib/                         # Moteurs de calcul et services métier
│   │   ├── adhan/                   # Implémentation locale des horaires de prière
│   │   ├── aladhanSyncService.ts    # Service de comparaison AlAdhan API
│   │   ├── astronomyMetrics.ts      # Calculs astronomiques et géocentriques
│   │   ├── audioService.ts          # Gestionnaire de lecture audio
│   │   ├── ephemeris.ts             # Éphémérides solaires et lunaires
│   │   ├── hijri.ts / hijriUmmAlQura.ts # Calendrier hégirien et Umm al-Qura
│   │   ├── prayerService.ts         # Orchestration des prières
│   │   ├── settingsService.ts       # Sauvegarde et persistance AsyncStorage
│   │   └── weatherService.ts        # Client Open-Meteo
│   ├── native/                      # Ponts natifs React Native (PrayerWidget)
│   ├── notifications/               # Service de notifications Notifee
│   ├── quran/                       # Cœur du module Coran (catalogue, audio, types)
│   │   ├── quranService.ts          # Service d'accès aux versets et streaming
│   │   ├── recitersCatalog.ts       # Liste des récitateurs certifiés
│   │   ├── surahLoaders.ts          # Chargeurs statiques des 114 sourates
│   │   └── surahsCatalog.ts         # Métadonnées complètes des sourates
│   ├── theme/                       # Design tokens, couleurs et ThemeContext
│   └── widget/                      # Synchronisation des widgets Android
├── App.tsx                          # Composant racine et routage principal
├── app.json                         # Configuration Expo, permissions et plugins
├── index.js                         # Point d'entrée natif et écouteurs d'arrière-plan
├── package.json                     # Dépendances et scripts de développement
└── tsconfig.json                    # Configuration stricte TypeScript
```

---

## 🛠️ Stack Technique

| Domaine | Technologies |
| :--- | :--- |
| **Plateforme** | [React Native 0.83](https://reactnative.dev/) avec [Expo SDK 55](https://expo.dev/) (Nouvelle Architecture Fabric) |
| **Langage** | [TypeScript 5.3](https://www.typescriptlang.org/) (Typage strict sans omission) |
| **Moteurs Célestes** | `adhan-js` (port TypeScript natif) & `astronomy-engine` (calculs géocentriques haute précision) |
| **Notifications** | [@notifee/react-native](https://notifee.app/) (Canaux d'importance haute et déclencheurs programmés) |
| **Audio** | `expo-audio` (Streaming et lecture fluide des récitations coraniques) |
| **Capteurs & Localisation**| `expo-sensors` (Magnétomètre/Gyroscope), `expo-location` (GPS & géocodage inversé), `expo-haptics` |
| **Animations & Graphismes** | `lottie-react-native` (Meteocons), `react-native-svg`, `expo-linear-gradient` |
| **Stockage Local** | `@react-native-async-storage/async-storage` |

---

## 🚀 Scripts et Outils

Le projet dispose de commandes de scripts automatisées pour la maintenance et la validation :

```bash
# Lancer le serveur de développement Metro
npm start

# Compiler et lancer l'application sur un appareil/émulateur Android
npm run android

# Compiler et lancer l'application sur simulateur iOS
npm run ios

# Vérifier la rigueur du typage TypeScript dans tout le projet
npm run typecheck

# Synchroniser automatiquement tous les formats d'icônes et SVG (Android + iOS + Expo)
npm run sync:icons

# Vérifier l'intégrité intégrale des 114 sourates et 6 236 versets du Coran
npm run verify:quran
```

### Détail des scripts personnalisés :
- **`npm run sync:icons`** : Lit les ressources maîtresses dans `branding/` et génère instantanément :
  - Les SVG inlinés pour React Native dans `assets/` et `src/assets/mihrabSvg.ts`.
  - Les PNG maîtres Expo dans `assets/` (`01_mihrab.png`, `adaptive-icon.png`, `mihrab_splash.png`).
  - Les icônes matricielles Android WebP (`res/mipmap-*`).
  - Les icônes adaptatives Android XML (`mipmap-anydpi-v26/ic_launcher.xml` et `ic_launcher_round.xml`).
  - Les icônes de notification Android (`res/drawable-*/notification_icon.png`).
  - La suite complète de 18 icônes iOS dans `assets/ios/AppIcon.appiconset/` avec son fichier `Contents.json`.
- **`npm run verify:quran`** : Parcourt les 114 fichiers de sourates dans `assets/quran/surahs/`, s'assure de la cohérence des 6 236 versets, vérifie le texte arabe uthmanique et valide la correspondance bijective avec les traductions française (Hamidullah) et anglaise (Sahih International).

---

## 💻 Installation & Prise en Main

1. **Cloner le projet** :
   ```bash
   git clone https://github.com/Jamarwan/wal-asr.git
   cd wal-asr
   ```

2. **Installer les dépendances** :
   ```bash
   npm install
   ```

3. **Vérifier l'environnement** :
   ```bash
   npm run typecheck
   npm run verify:quran
   ```

4. **Lancer l'application** :
   ```bash
   # Sur Android
   npm run android

   # Ou via le menu interactif Expo
   npm start
   ```

---

## 📄 Licence

Ce projet est distribué sous la **licence MIT**. Vous êtes libre de l'utiliser, de le modifier et de contribuer à son amélioration.
