# 🌟 Wal-Asr v1.1.5 · Affichage météo et AOD harmonisés

Une mise à jour qui facilite le choix des unités de température et améliore la lisibilité de l’affichage permanent en français, anglais et arabe.

---

### ☀️ Expérience visuelle & météo
- Choix global entre Celsius et Fahrenheit, appliqué aux écrans météo, à l’AOD et aux widgets Android.
- Affichage de l’unité et des chiffres adapté à l’interface arabe.
- Capture AOD arabe actualisée avec des libellés traduits.

### 🕌 Calculs & compréhension
- Présentation plus claire des méthodes, paramètres astronomiques et estimations du croissant dans les README multilingues.
- Les estimations de visibilité du croissant restent présentées comme des résultats de modèles, et non comme une confirmation d’observation visuelle.

### 🎨 Ergonomie & multilingue
- Traduction des libellés de l’AOD (phase lunaire, commandes, consignes) en français, anglais et arabe.
- Ajout du réglage d’unité de température dans les préférences d’affichage, avec synchronisation des widgets.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : passage à la version `1.1.5` (code Android `17`).
- **Synchronisation des versions** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript stricte** : `npm run typecheck` validé.
- **Distribution** : publication Android déclenchée par le tag GitHub `v1.1.5`.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.1.5` (code `17`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
