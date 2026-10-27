# 🌟 Wal-Asr v1.1.7 · Tracés célestes continus

Une version corrective qui améliore la continuité des trajectoires du Soleil et de la Lune sur les bannières du ciel.

---

### ☀️ Expérience céleste & bannières
- Conservation de l’ordre temporel des points lors du tracé des trajectoires célestes.
- Continuité de l’arc lorsque la Lune passe près du zénith, notamment sur la bannière de la Sainte Kaaba.
- Suppression des raccords horizontaux artificiels aux limites de la carte, sans modifier la position ni l’apparence du disque lunaire.

### 🕌 Calculs & représentation
- Les positions et éphémérides restent inchangées ; seule la construction visuelle des lignes de trajectoire est corrigée.

### 🎨 Stabilité & ergonomie
- Ajustement limité aux chemins SVG des trajectoires afin de préserver les deux cadrages de bannière.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : passage à la version `1.1.7` (code Android `19`).
- **Synchronisation des versions** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript stricte** : `npm run typecheck` validé.
- **Distribution** : publication Android déclenchée par le tag GitHub `v1.1.7`.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.1.7` (code `19`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
