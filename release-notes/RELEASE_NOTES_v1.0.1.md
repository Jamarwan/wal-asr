# 🌟 Wal-Asr v1.0.1 · Pureté Céleste & Ergonomie Visuelle

Mise à jour d'optimisation ergonomique et de fidélité visuelle de **Wal-Asr (العَصْر)** : libération complète de la voûte céleste sur les widgets dynamiques, alignement horizontal élégant de la météo au sol, adaptation chromatique intelligente du logo de l'en-tête selon la nébulosité et synchronisation des miniatures de widgets.

---

### ☀️ Écran d'Accueil & Widgets Android Célestes (07 & 08)
- **Voûte Céleste Intégralement Libérée** : Suppression de l'icône météo cartoon redondante sur les bannières célestes des widgets **07 (Céleste)** et **08 (Dashboard)**. Le ciel vectoriel illustre désormais en direct et de manière auto-suffisante la position exacte des astres (Soleil, Lune, trajectoire zénithale), le cycle jour/nuit et la couverture nuageuse.
- **Alignement Horizontal au Sol** :
  - La température principale est dorénavant positionnée au sol à gauche, immédiatement avant le bloc d'informations textuelles.
  - Disposition compacte et harmonieuse de la condition, de la température ressentie et des températures extrêmes de la journée, laissant plus de 60% de la largeur du widget dégagée pour la silhouette de la mosquée et les dunes.
- **Performance & Économie d'Énergie** : Suppression du rendu bitmap Lottie superflu sur les widgets à bannière dynamique, réduisant l'empreinte mémoire et accélérant la fréquence de rafraîchissement des widgets.

---

### 🎨 Dynamique Chromatique de l'En-Tête & Grade AAA
- **Contraste Intelligent sur Ciel Diurne Couvert** : Prise en compte de la nébulosité diurne réelle (`cloudCover >= 35%`, aérosols ou brume) dans le calcul de la luminance perçue de la bannière dynamique (`DynamicBanner`).
- **Bascule Automatique en Bleu Pétrole (`#004D5A`)** : Par temps couvert ou laiteux en journée, le logo officiel Wal-Asr ainsi que les badges d'en-tête (sélecteur de thème, veilleuse AOD) adoptent instantanément la teinte Bleu Pétrole profonde avec un contraste royal certifié Grade AAA, supprimant tout effet de délavage visuel sur fond de nuages clairs.

---

### 🖼️ Miniatures & Design System
- **Régénération Complète des Prévisualisations** : Synchronisation vectorielle SVG et matricielle PNG de l'ensemble des 8 miniatures officielles de widgets pour les thèmes **Clair** et **Sombre**.
---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.1` (Code `2`).
- **Synchronisation dynamique intégrale** : Alignement strict dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé avec 0 erreur.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub.

---

### 📦 Informations sur l'exécutable
| Propriété | Spécification Officielle |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.1` (Code `2`) |
| **Plateforme** | Android 7.0+ (Nougat, API 24) jusqu'à Android 15/16 (API 36) |
| **Architecture** | `arm64-v8a` & universelle |
| **Écosystème** | React Native, Expo, Hermes V8, Android Native NDK |
| **Confidentialité** | 100% Hors-ligne · 0 traqueur · 0 publicité · Données chiffrées en local |
| **Licence** | GNU GPLv3 — Logiciel Libre Liturgique & Astronomique |
