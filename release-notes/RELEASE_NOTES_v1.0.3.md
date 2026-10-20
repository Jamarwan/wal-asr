# 🌟 Wal-Asr v1.0.3 · Télémétrie Climatique Contextuelle & Harmonisation Météo

Harmonisation géophysique de la télémétrie météorologique de **Wal-Asr (العَصْر)** : adaptation automatique de la terminologie atmosphérique selon la latitude et le climat (pluie fine en zone tropicale / bruine en zone tempérée, brume de poussière saharienne), affinage probabiliste de la prévision glissante 24h et clarté visuelle renforcée.

---

### 🌤️ Télémétrie Atmosphérique & Contextualisation Climatique
- **Adaptation Géographique du Vocabulaire Météo** :
  - **Climats tropicaux, sahéliens et arides** (|lat| ≤ 30° ou T ≥ 22°C, ex. Dakar, Sahel, Afrique de l'Ouest, Golfe, Maghreb) :
    - Les précipitations faibles (WMO 51–55) sont désormais rigoureusement qualifiées de **« Pluie fine »** (FR), **« Light rain »** (EN), **« مطر خفيف »** (AR). Le phénomène de bruine (stratus froid maritime) n'existant pas dans ces atmosphères à coalescence chaude, la terminologie s'aligne fidèlement sur la réalité vécue.
    - En présence d'air sec et de particules en suspension (aérosols sahariens, Harmattan), la visibilité réduite bascule automatiquement vers **« Brume de poussière »** / **« عوالق ترابية »** avec l'animation Lottie vectorielle dédiée (`dust-day` / `dust-night`).
  - **Climats tempérés océaniques et continentaux** (|lat| > 30° et T < 22°C, ex. Europe) :
    - Conservation de la nomenclature météorologique classique : **« Bruine »** (FR), **« Drizzle »** (EN), **« رذاذ »** (AR) et « Bruine verglaçante ».

---

### 📊 Prévisions Horaires 24h & Cohérence Probabiliste
- **Suppression des Falaises Artificielles de Probabilité** :
  - Le créneau horaire immédiat (`Maint.`) ne force plus arbitrairement 100 % de probabilité lors d'une trace de pluie ; il restitue la probabilité statistique d'ensemble continue issue des modèles, avec plancher garanti (80 %) uniquement lors d'une averse établie.
- **Résolution des Conflits Visuels Ciel / Ondées Convectives** :
  - En présence d'un risque élevé d'averses locales (PoP ≥ 50 %) sous ciel annoncé clair par le modèle déterministe, le ciel bascule automatiquement en **« Éclaircies / Partiellement nuageux »** (WMO 2) pour afficher les cumulus précurseurs d'ondée plutôt qu'un soleil radieux contradictoire.

---

### 🎨 Clarté Visuelle & Widgets Android
- **Bandeau 24 Heures Clarifié** :
  - Insertion d'une icône gouttelette vectorielle (`Feather droplet`) devant le pourcentage de pluie pour lever toute ambiguïté avec l'humidité relative.
  - Filtrage des bruits statistiques sous 15 % pour préserver la pureté visuelle des créneaux dégagés.
- **Bannière Céleste Dynamique** :
  - Déclenchement de l'animation de pluie vectorielle calé sur le seuil d'intensité effectif (≥ 0,5 mm/h), évitant le déclenchement de traînées pluvieuses lors de simples nébulosités vaporeuses.
- **Widgets & Cartes Dédiées** :
  - Transmission des coordonnées et températures locales aux widgets Android et aux cartes Kaaba pour une restitution bilingue/trilingue toujours exacte.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.3` (Code `4`).
- **Synchronisation dynamique intégrale** : Alignement strict dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé avec 0 erreur.
- **Audit Astrophysique & Canonique** : 24 bancs d'épreuve passés avec succès à 100 %.
- **Distribution** : Prise en charge native d'Obtainium et des Releases GitHub.

---

### 📦 Informations sur l'exécutable
| Propriété | Spécification Officielle |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.3` (Code `4`) |
| **Plateforme** | Android 7.0+ (Nougat, API 24) jusqu'à Android 15/16 (API 36) |
| **Architecture** | `arm64-v8a` & universelle |
| **Écosystème** | React Native, Expo, Hermes V8, Android Native NDK |
| **Confidentialité** | 100% Hors-ligne · 0 traqueur · 0 publicité · Données chiffrées en local |
| **Licence** | GNU GPLv3 — Logiciel Libre Liturgique & Astronomique |
