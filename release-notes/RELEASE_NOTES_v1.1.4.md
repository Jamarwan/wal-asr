# 🌟 Wal-Asr v1.1.4 · Configuration TypeScript fiabilisée

Une mise à jour de maintenance qui nettoie la validation du cache des widgets et retire une option TypeScript dépréciée, sans modifier l’expérience fonctionnelle de l’application.

---

### ☀️ Télémétrie céleste & expérience visuelle
- Aucun changement visuel ou fonctionnel des bannières et widgets dans cette version.

### 🕌 Calculs & données
- Conservation des validations de coordonnées et des champs facultatifs du cache GPS des widgets, sans contrôles dupliqués.

### 🎨 Stabilité & maintenance
- Retrait de l’option `baseUrl` dépréciée par TypeScript et maintien de l’alias `@/*` avec une cible de chemin relative.
- Validation du typage après la mise à jour de la configuration.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : passage à la version `1.1.4` (code Android `16`).
- **Synchronisation des versions** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript stricte** : `npm run typecheck` validé.
- **Distribution** : publication Android déclenchée par le tag GitHub `v1.1.4`.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.1.4` (code `16`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
