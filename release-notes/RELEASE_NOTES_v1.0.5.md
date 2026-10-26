# 🌟 Wal-Asr v1.0.5 · Études Doctrinales, Seeing Céleste & Précision des Fuseaux

Cette version majeure parachève l'intégration native d'un module d'accès, de consultation et de partage 100% autonome et hors-ligne des études doctrinales et gnomoniques de référence en trois langues (Arabe, Anglais, Français). Elle introduit également un moteur astrophysique de seeing atmosphérique multi-couches (modèle Hufnagel-Valley avec courant-jet) et une gestion horlogère rigoureuse des fuseaux IANA et transitions d'heure d'été/hiver.

---

### 📚 Module Déployable « Études Doctrinales & Documentation » (100% Offline)
- **Consultation & Partage Natif Hors-Ligne** :
  - Intégration d'un panneau dépliable `ReligiousStudiesCard` positionné sous la concordance astronomique et jurisprudentielle.
  - Embarquement direct des études au sein du binaire applicatif (`assets/docs/`), permettant l'ouverture, la lecture et le partage natif Android en l'absence totale de connexion Internet :
    1. **La Détermination du Début Véritable de l'’Asr** (*تحديد البداية الحقيقية لوقت صلاة العصر*) : Gnomonique relative $S_0 + 1H$, hadīth de Gabriel, analyse comparative des écoles (Mithl vs Mithlayn, école Ḥanafite, tarjīḥ de l'Imam At-Taḥāwī, temps d'élection Mālikite jusqu'au jaunissement *Iṣfirār*).
    2. **La Prosternation des Ombres à l'Après-Midi / Al-Âsâl** (*سجود الظلال في الآصال والصلة بصلاة العصر*) : Sourate Ar-Ra'd (13:15), cosmologie des ombres dans le St Coran, analyse lexicographique d'Al-Âsâl (*Lisān al-'Arab*), distinction *Az-Zill* vs *Al-Fay'*, et concordance avec l'horaire de l'’Asr.
    3. **Guide Jurisprudentiel des Temps Limites des Prières** (*البيان الفقهي والفلكي للأوقات القصوى للصلوات*) : Définitions canoniques (Ikhtiyār, Idṭirār, Qaḍā'), repères célestes et calcul haute précision du milieu (*Niṣf al-Layl*) et du dernier tiers de la nuit (*Thuluth al-Layl*).
- **Trilinguisme Intégral (Français, Anglais, Arabe)** :
  - Adaptation bilingue et trilingue avec sélection instantanée de la langue de lecture, respect scrupuleux de la typographie arabe sacrée et gestion native RTL (droite-à-gauche).
- **Design Épuré & Typographique** :
  - Badges textuels clairs (`[ DOCX ]`, `[ PDF ]`, `[ Partager ]`) avec bordure Or Métallique 7-stops fidèle à la charte graphique officielle de Wal-Asr.
- **Logos & Identité Calligraphique** :
  - Intégration des déclinaisons officielles du logo Wal-Asr en calligraphie arabe (variantes Or, Pétrole, Crème).

---

### 🔭 Seeing Optique Atmosphérique & Modèle Céleste Multi-Couches
- **Modèle Astrophysique Hufnagel-Valley** :
  - Intégration dans le moteur physique (`astronomyPhysics.ts`) d'un calcul prédictif de la turbulence atmosphérique et du seeing optique (résolution angulaire en secondes d'arc) combinant :
    - Températures multi-isobares : surface (2 m), 850 hPa (~1 500 m), 500 hPa (~5 500 m) et tropopause à 200 hPa (~11 800 m).
    - Vitesse des vents au sol (10 m) et au niveau du **courant-jet (jet stream à 200 hPa)** via Open-Meteo haute altitude.
  - Télémétrie en temps réel sur la clarté d'observation de la Lune (`MoonDetailView`) et de la Kaaba (`KaabaObservatoryCard`).
- **Visibilité et Aérosols Réévalués** :
  - Distinction dynamique entre brume sèche, poussières désertiques (harmattan, Sahara, Arabie) et brouillard selon la formule de Koschmieder corrigée de l'hygrométrie et de l'épaisseur optique des aérosols (AOD / CAMS).

---

### ⏱️ Fuseaux Horaires IANA & Précision Temporelle (DST Transitions)
- **Moteur Temporel Dédié (`timeZoneUtils.ts`)** :
  - Résolution déterministe des décalages UTC locaux basée sur `Intl.DateTimeFormat` et l'identifiant IANA du lieu (ex. `Africa/Dakar`, `Asia/Riyadh`, `Europe/Paris`).
  - Prise en charge des bascules heure d'été / heure d'hiver (DST) sans distorsion ni décalage d'une heure sur la prévision glissante des 24 heures et des 7 jours.
  - Conversion bidirectionnelle robuste heure locale murale $\leftrightarrow$ instant UTC absolu.

---

### 📱 Widgets Android & Expérience Visuelle
- **Précision des repères astronomiques nocturnes** :
  - Sur les grands widgets Dashboard (4x4) et Céleste (4x3), la barre de progression explicite désormais les étapes nocturnes (`Milieu nuit (- 36 min)`, `Dernier tiers (- 1h45)`) pour une lecture limpide et sans ambiguïté avec le décompte du Fajr.

---

### 🌐 Documentation & Publications Externes
- **Guides Officiels & Dépôt GitHub** :
  - Actualisation des guides et documents multilingues (`README.md`, `README.en.md`, `README.ar.md`).
  - Tableaux de téléchargement direct des fichiers `.docx` et `.pdf` attachés aux assets officiels de la Release GitHub.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Maintien de la version applicative** : Version `1.0.5` (Code `6`).
- **Synchronisation dynamique intégrale** : Alignement strict dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé avec 0 erreur.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub.

---

### 📦 Informations sur l'exécutable
| Propriété | Spécification Officielle |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.5` (Code `6`) |
| **Plateforme** | Android 7.0+ (Nougat, API 24) jusqu'à Android 15/16 (API 36) |
| **Architecture** | `arm64-v8a` & universelle |
| **Écosystème** | React Native, Expo, Hermes V8, Android Native NDK |
| **Confidentialité** | 100% Autonome · 0 traqueur · 0 publicité · Données chiffrées en local |
| **Licence** | GNU GPLv3 — Logiciel Libre Liturgique & Astronomique |
