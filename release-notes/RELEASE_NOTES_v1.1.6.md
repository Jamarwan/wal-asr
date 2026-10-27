# 🌟 Wal-Asr v1.1.6 · Widgets actualisés au déverrouillage

Une mise à jour de fiabilité qui rafraîchit les widgets après le déverrouillage et protège l’actualisation native des interruptions prématurées du système.

---

### ☀️ Widgets & données à jour
- Réactualisation des widgets Wal-Asr au déverrouillage lorsque le processus de l’application est actif.
- Mise à jour native immédiate, suivie du recalcul en arrière-plan des données de prière, météo et informations célestes.
- Maintien du traitement système jusqu’à la fin de la mise à jour native des widgets.

### 🕌 Horaires & informations
- Conservation des actualisations au démarrage de l’appareil, au changement de date, d’heure ou de fuseau horaire.
- Limitation des actualisations rapprochées pour éviter les traitements et requêtes réseau redondants.

### 🎨 Stabilité & ergonomie
- Fiabilisation des événements Android de déverrouillage selon les règles de réception des broadcasts système.
- Aucun changement de présentation des widgets.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : passage à la version `1.1.6` (code Android `18`).
- **Synchronisation des versions** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript stricte** : `npm run typecheck` validé.
- **Validation Android** : compilation Kotlin Release validée.
- **Distribution** : publication Android déclenchée par le tag GitHub `v1.1.6`.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.1.6` (code `18`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
