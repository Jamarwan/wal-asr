# 🌟 Wal-Asr v1.0.5 · Études Doctrinales & Perfectionnements Liturgiques

Intégration d'un module déployable d'accès, de consultation et de partage des études doctrinales et gnomoniques de référence, mise à disposition des publications aux formats Word (.docx) et PDF, et perfectionnement de l'interface sans icônes superflues.

---

### 📚 Module Déployable « Études & Documentation »
- **Accès Direct & Partage Natif** :
  - Intégration d'un nouveau bouton-panneau dépliable `ReligiousStudiesCard` positionné directement sous la concordance astronomique et jurisprudentielle.
  - Consultation, téléchargement et partage natif sous Android des trois grandes études doctrinales et gnomoniques de référence du projet :
    1. **La Détermination du Début Véritable de l'’Asr** : Gnomonique relative $S_0 + 1H$, hadīth de Gabriel, analyse comparative des écoles (Mithl vs Mithlayn, école Ḥanafite, tarjīḥ de l'Imam At-Taḥāwī, temps d'élection Mālikite jusqu'au jaunissement *Iṣfirār*).
    2. **La Prosternation des Ombres à l'Après-Midi (Al-Âsâl)** : Sourate Ar-Ra'd (13:15), cosmologie coranique des ombres, analyse lexicographique d'Al-Âsâl (*Lisān al-'Arab*), distinction *Az-Zill* vs *Al-Fay'*, et concordance avec l'horaire de l'’Asr.
    3. **Guide Jurisprudentiel des Temps Limites des Prières** : Définitions canoniques (Ikhtiyār, Idṭirār, Qaḍā'), repères célestes et calcul haute précision du milieu (*Niṣf al-Layl*) et du dernier tiers de la nuit (*Thuluth al-Layl*).
- **Design Épuré & Typographique** :
  - Badges textuels clairs et typographiés (`[ DOCX ]`, `[ PDF ]`, `[ Partager ]`) avec bordure Or Métallique 7-stops fidèle à la charte graphique de Wal-Asr.
- **Support Multilingue Intégral** :
  - Traduction et adaptation culturelle complète de l'interface en Français, Anglais et Arabe avec gestion native du sens d'écriture droite-à-gauche (RTL).

---

### 🌐 Documentation & Téléchargement Direct sur GitHub Releases
- **Mise à Jour des Guides Officiels** :
  - Actualisation des fichiers de documentation multilingues (`README.md`, `README.en.md`, `README.ar.md`).
  - Tableaux de téléchargement direct des fichiers `.docx` et `.pdf` hébergés sur les Releases officielles GitHub pour les utilisateurs externes.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.5` (Code `6`).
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
