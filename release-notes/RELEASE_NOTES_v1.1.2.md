# 🌟 Wal-Asr v1.1.2 · Widgets actualisés au déverrouillage

Les widgets reprennent leurs données à jour lorsque l’écran est déverrouillé, avec un rafraîchissement natif immédiat suivi d’un recalcul des informations de l’application en arrière-plan.

---

### ☀️ Télémétrie céleste & expérience visuelle
- Actualisation de la bannière céleste et des positions du Soleil et de la Lune à partir de l’heure et de la position disponibles.
- Rafraîchissement des marées, de la date hégirienne et des informations affichées dans les widgets.

### 🌦️ Météo & horaires
- Rechargement de la météo et recalcul des horaires de prière lors de l’actualisation en arrière-plan.
- Utilisation des dernières coordonnées GPS mises en cache, ou de la ville choisie si aucune position récente n’est disponible.
- Limitation des événements système redondants et des actualisations réseau rapprochées.

### 🎨 Fiabilité & expérience
- Mise à jour immédiate des widgets avec les données enregistrées, suivie de leur recalcul lorsque l’application peut exécuter sa tâche en arrière-plan.
- Actualisation également déclenchée au démarrage et lors des changements de date, d’heure ou de fuseau horaire.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : passage à la version `1.1.2` (code Android `14`).
- **Synchronisation des versions** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript stricte** : `npm run typecheck` validé.
- **Compilation Android** : compilation Kotlin ciblée validée avec `:app:compileDebugKotlin`.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.1.2` (code `14`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
