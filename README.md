# Wal-asr (وَالْعَصْرِ)

<div align="center">

![Wal-asr Banner](https://img.shields.io/badge/Wal--asr-%D9%88%D9%8E%D8%A7%D9%84%D8%B9%D9%8E%D8%B5%D9%92%D8%B1%D9%90-1F5F4A?style=for-the-badge)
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

## 🎨 Charte Graphique : Émeraude Noble & Ardoise Céleste (Mihrab)

Wal-asr adopte la charte graphique noble de **Mihrab**, conjuguant spiritualité, pureté et lisibilité maximale :

### 🌌 Mode Sombre : Ardoise Profonde & Émeraude Lumineux
- **Fond d'écran principal** : Ardoise nocturne profonde (`#0B1120`, *Midnight Slate*).
- **Cartes & Conteneurs** : Ardoise texturée (`#1E293B`, *Slate 800*).
- **Surfaces de contrôle & Puces** : Ardoise relevée (`#283548` / `#334155`).
- **Vert Émeraude d'accent** : `#46A081` (*Lifted Emerald*, contraste optimisé de 5.9:1 sur fond sombre).
- **Surbrillances douces (*Tint*)** : `#13382C` (fond doux pour les états actifs et badges).
- **Or céleste (*Gold*)** : `#F59E0B` / `#FBBF24` (compte à rebours de prière et identité Wal-asr).

### ☀️ Mode Clair : Papier Chaud & Émeraude Profond
- **Fond d'écran principal** : Papier chaud naturel (`#FAF7F2`, *Warm Paper* issu de Mihrab).
- **Cartes & Conteneurs** : Blanc pur (`#FFFFFF`) et parchemin doux (`#FFFDF9`).
- **Vert Émeraude d'accent** : `#1F5F4A` (*Deep Emerald* officiel, contraste exceptionnel de 7:1 sur fond papier).
- **Surbrillances douces (*Tint*)** : `#E2EEE9`.
- **Typographie Encre** : `#1A1814` (*Deep Ink*).

---

## 🚀 Parcours d'Onboarding Interactif (Premier Lancement)

À la première ouverture, Wal-asr guide l'utilisateur à travers 4 étapes épurées et intuitives :

1. **Écran 1 — Bienvenue & Sérénité** :
   - Présentation de l'identité visuelle avec calligraphie arabe *وَالْعَصْرِ* et animation céleste Meteocons.
   - Présentation des piliers : calculs 100% hors-ligne, zéro publicité, respect absolu de la vie privée.
2. **Écran 2 — Localisation & Position** :
   - Détection GPS automatique en un clic avec géocodage inversé de la ville.
   - Sélection alternative instantanée parmi une sélection de métropoles majeures (La Mecque, Médine, Jérusalem, Le Caire, Dubaï, Dakar, Paris, Istanbul, etc.).
3. **Écran 3 — Convention de Calcul & Madhhab** :
   - Choix de la méthode officielle (Ligue Islamique Mondiale, Oumm al-Qura, Égypte, ISNA, Diyanet, etc.).
   - Choix de l'école juridique (Madhhab Standard / Shafi'i / Maliki vs Hanafi pour l'Asr).
4. **Écran 4 — Ambiance Visuelle & Démarrage** :
   - Sélection du thème initial : *Ardoise & Émeraude (Nuit)*, *Papier Chaud (Jour)* ou *Automatique (Système)*.
   - Bouton d'action « Commencer l'expérience » assurant la transition fluide vers le tableau de bord.

---

## 🔑 Autonomie & Zéro Clé API

> **Faut-il des clés d'API ?**  
> **Non, aucune clé n'est obligatoire !** Tout le cœur de l'application est conçu pour être 100% autonome :
> - **Météo en direct & Prévisions 24h** : Utilise l'API ouverte **Open-Meteo** (précision WMO, zéro clé, zéro quota bloquant).
> - **Horaires de Prière & Sunnah** : Calculs 100% locaux et hors-ligne via l'implémentation complète de **adhan-js**.
> - **Mécanique Céleste & Lune** : Calculs géocentriques en temps réel propulsés par **astronomy-engine** (hors-ligne).
> - **Orientation & Localisation** : Capteurs matériels intégrés de l'appareil (GPS via `expo-location`, magnétomètre via `expo-sensors`).

---

## ✨ Fonctionnalités Célestes & Météo

- **🕌 Horaires de Prière & Sunnah** : 6 prières quotidiennes, compte à rebours précis, barre de progression journalière, milieu de la nuit et dernier tiers (Tahajjud).
- **☀️ Éphémérides Solaires Épurées** : Badge d'en-tête horodaté (`Jour : 12h 06m`), rangée de 3 métriques sans doublon (Lever, Zénith, Coucher) et tableau des crépuscules (civil, nautique, astronomique).
- **🌙 Lune & Mini-Carte « Prochaine Phase »** : Terminateur SVG dynamique (`MoonPhaseIcon`), compte à rebours, jauge animée (`MoonProgressBar`) et date/heure du pic céleste.
- **🌤️ Météo 24 Heures** : 43 animations vectorielles Lottie Meteocons avec horodatage convivial (`Maintenant`, `22:00`, `23:00`, ...).
- **🧭 Boussole Qibla Sensorielle** : Cap magnétique direct vers la Kaaba avec statut d'alignement interactif.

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
