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

Inspirée par la sourate éponyme *« Par le Temps »* (وَالْعَصْرِ), **Wal-asr** allie rigueur astronomique millimétrique et interface mobile moderne.
Conçue sans dépendance à des clés payantes, l'application fonctionne de manière autonome, respectueuse de la vie privée et hors-ligne pour tous ses calculs célestes.

---

## 🔑 Autonomie & Gestion des Clés API

> **Faut-il des clés d'API éventuelles ?**  
> **Non, aucune clé n'est obligatoire !** Tout le cœur de l'application est conçu pour fonctionner sans friction et sans coût :
> - **Météo en direct & Prévisions 24h** : Utilise l'API ouverte **Open-Meteo** (haute précision WMO, entièrement libre, zéro clé API requise, zéro quota bloquant).
> - **Horaires de Prière & Sunnah** : Calculs 100% locaux et hors-ligne via l'implémentation complète de **adhan-js**.
> - **Mécanique Céleste & Lune** : Calculs géocentriques et topocentriques en temps réel propulsés par **astronomy-engine** (hors-ligne).
> - **Orientation & Localisation** : Capteurs matériels intégrés de l'appareil (GPS via `expo-location`, magnétomètre via `expo-sensors`).

---

## ✨ Fonctionnalités Clés

### 1. 🕌 Moteur de Prière Complet (Adhan-js Développeur)
- **Calculs officiels mondiaux** : Ligue Islamique Mondiale (MWL), Oumm al-Qura (Makkah), ISNA, autorité égyptienne, Karachi, Téhéran, Koweït, Qatar, Singapour, Turquie (Diyanet), France (UOIF 12°), Russie, Dubaï, etc.
- **Règles juridiques (Madhhab)** : Shafi'i / Maliki / Hanbali (`standard`) et Hanafi (`hanafi`).
- **Résolution des hautes latitudes** : Nuit médiane (*Middle of the Night*), septième de nuit (*Seventh of the Night*), basé sur l'angle (*Angle-based*).
- **Résolution du cercle polaire** : Méthode de la ville la plus proche (*AqrabBalad*) et de la latitude la plus proche (*AqrabLat*).
- **Ajustements manuels (offsets)** : Décalage en minutes configurable indépendamment pour chaque prière (Fajr, Chourouq, Dhouhr, Asr, Maghrib, Icha).
- **Temps Sunnah de la nuit** : Calcul automatique du *Milieu de la Nuit* et du *Dernier Tiers* (temps privilégié de Tahajjud).

### 2. ☀️ Éphémérides Solaires Épurées (Alignement Haute Visibilité)
- **Présentation sans redondance** :
  - La **Durée du Jour** est élégamment affichée dans un badge d'en-tête horodaté (`Jour : 12h 06m`).
  - Les métriques solaires sont organisées sur **une seule rangée équilibrée à 3 colonnes** :
    - 🌅 **Lever** (animation Lottie `sunrise`)
    - ☀️ **Zénith / Midi Solaire** (animation Lottie `clear-day`)
    - 🌇 **Coucher** (animation Lottie `sunset`)
- **Tableau des crépuscules astronomiques** :
  - Crépuscule civil (-6°)
  - Crépuscule nautique (-12°)
  - Crépuscule astronomique (-18°)

### 3. 🌙 Lune, Phases & « Prochaine Phase » Majeure
- **Phase actuelle** : Illumination exacte en temps réel et terminateur SVG dynamically morphing (`MoonPhaseIcon`).
- **Mini-carte d'Évolution Astro (« Prochaine Phase »)** :
  - Détection automatique du prochain quartier majeur via `Astronomy.SearchMoonQuarter`.
  - Bulle d'icône dédiée représentant la phase à venir.
  - Compte à rebours textuel intelligent (`Aujourd'hui`, `Demain`, `Dans X j`).
  - Jauge de progression animée (`MoonProgressBar`) avec indicateur du pourcentage actuel et cible.
  - Date et heure exacte du pic céleste (`Samedi 28 sept. à 14:45`).

### 4. 🌤️ Météo & Prévisions 24 Heures
- **43 Animations Lottie Meteocons** : Rendu vectoriel dynamique haute fidélité selon les conditions météo et le cycle jour/nuit.
- **Prévisions 24 Heures horizontales** : Horodatage convivial (`Maintenant`, `22:00`, `23:00`, ...) au lieu des chaînes ISO brutes, avec icônes animées, températures et probabilités de précipitations.

### 5. 🎨 Thème Dynamique (Sombre Céleste / Clair Haute Visibilité / Auto)
- Support complet du mode sombre et clair via `ThemeProvider` et le hook `useTheme()`.
- Adaptation dynamique immédiate de toutes les cartes, bordures, contrastes typographiques et modale de personnalisation.

### 6. 🧭 Boussole Qibla Sensorielle
- Calcul trigonométrique du grand cercle vers la Kaaba à La Mecque (21.4225° N, 39.8262° E).
- Aiguille de boussole réactive orientée en direct grâce au magnétomètre matériel avec statut d'alignement.

---

## 🛠️ Stack Technique

- **Framework** : React Native 0.83, Expo SDK 55 (Architecture Nouvelle / Fabric)
- **Langage** : TypeScript 5.3 (Typage strict 100% validé)
- **Moteurs de calcul** : `adhan` (port TypeScript direct) & `astronomy-engine`
- **Graphismes & Animations** : `lottie-react-native` 7.3.4, `react-native-svg`, `expo-linear-gradient`
- **Capteurs & Environnement** : `expo-sensors`, `expo-location`, `react-native-safe-area-context`

---

## 🚀 Démarrage Rapide

```bash
# Cloner le dépôt
git clone https://github.com/Jamarwan/wal-asr.git
cd wal-asr

# Installer les dépendances
npm install

# Démarrer le serveur de développement Metro
npm start

# Lancer sur appareil Android connecté
npx expo run:android
```

---

## 📄 Licence

Ce projet est sous licence MIT. Libre d'utilisation et de contribution.
