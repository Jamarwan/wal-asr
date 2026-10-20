# 🌟 Wal-Asr v1.0.2 · Bandeau Temporel Épuré & Compte à Rebours Delta

Mise à jour d'élégance typographique et de clarté fonctionnelle de **Wal-Asr (العَصْر)** : centrage de la double date grégorienne et hégirienne dans le bandeau intermédiaire des widgets, suppression des redondances de la voûte céleste, et adoption du format chronomètre delta (`- 42 min`) sur la barre de progression liturgique.

---

### ☀️ Widgets Android Célestes (07 & 08) : Épuration & Hiérarchie d'Information
- **Bandeau Temporel Harmonisé & Centré** :
  - La pastille de dates (grégorienne et hégirienne) est désormais intégrée et parfaitement centrée dans le bandeau horizontal principal (`jeu. 8 oct. • 27 Rabia ath-Thani 1448`).
  - Remplacement du libellé textuel redondant *"PROCHAINE PRIÈRE"*, l'échéance liturgique imminente étant déjà identifiée sans ambiguïté par la carte active en surbrillance Or/Émeraude et la barre de progression dynamique.
- **Dégagement Intégral du Sommet de la Fresque** :
  - Le coin supérieur droit de la bannière céleste est dorénavant totalement libéré, laissant respirer la voûte céleste et ses dégradés dynamiques.
  - Seul le badge de localisation interactif (`[Dakar ↻]`) orne le coin supérieur gauche avec discrétion.
- **Compte à Rebours Delta / Chronomètre (`- 42 min`)** :
  - Le pourcentage d'écoulement (`79% écoulé`) à droite de la barre de progression cède la place à un décompte en temps restant intuitif au format chronomètre (`- 42 min`, `- 2 h 03 min`).
  - Lisibilité instantanée du temps restant avant l'adhan, sans surcharge cognitive.

---

### 🖼️ Miniatures & Design System
- **Régénération Dual-Mode (Light & Dark)** : Synchronisation vectorielle SVG et matricielle PNG de l'ensemble des prévisualisations officielles des widgets 07 (Céleste) et 08 (Dashboard) intégrant les nouveaux gabarits.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.2` (Code `3`).
- **Synchronisation dynamique intégrale** : Alignement strict dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé avec 0 erreur.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub.

---

### 📦 Informations sur l'exécutable
| Propriété | Spécification Officielle |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.2` (Code `3`) |
| **Plateforme** | Android 7.0+ (Nougat, API 24) jusqu'à Android 15/16 (API 36) |
| **Architecture** | `arm64-v8a` & universelle |
| **Écosystème** | React Native, Expo, Hermes V8, Android Native NDK |
| **Confidentialité** | 100% Hors-ligne · 0 traqueur · 0 publicité · Données chiffrées en local |
| **Licence** | GNU GPLv3 — Logiciel Libre Liturgique & Astronomique |
