# 🌟 Wal-Asr v1.0.5 · Harmonisation Terminologique & Optimisation

Mise à jour apportant l'harmonisation de la terminologie astronomique francophone du calendrier hégirien et de la visibilité lunaire.

---

### 🌙 Précision & Rigueur Terminologique
- **Harmonisation de la colonne de visibilité lunaire (`SaudiUmmAlQuraCard.tsx`)** : Traduction de l'en-tête `المكث` vers le terme astronomique officiel francophone **« Séjour »** (durée en minutes durant laquelle le croissant demeure au-dessus de l'horizon après le coucher du Soleil).
- **Conformité du rapport d'observation du croissant (`CrescentReportModal.tsx`)** : Harmonisation de l'indicateur de temps lunaire post-crépusculaire de *« Retard »* vers **« Séjour »** pour une parfaite cohérence sémantique entre les écrans.

---

### 🛠️ Architecture, Versioning & Déploiement
- **Montée de version applicative** : Passage officiel à la version `1.0.5` (Code `6`).
- **Synchronisation dynamique intégrale** : Mise à jour synchronisée dans `app.json`, `package.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript Stricte** : `tsc --noEmit` validé à 0 erreur.
- **Mise à jour automatique** : Détection et mise à jour transparente via Obtainium et GitHub Releases.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.5` (Code `6`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% Autonome, sans publicité, sans traçage |
