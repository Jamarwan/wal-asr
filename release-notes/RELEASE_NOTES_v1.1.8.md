# 🌟 Wal-Asr v1.1.8 · Widgets plus cohérents

Une mise à jour corrective qui harmonise les décomptes de prière et améliore le rafraîchissement des widgets en arrière-plan.

---

### ☀️ Widgets & actualisation
- Les alarmes natives de mise à jour des widgets déclenchent désormais aussi une tentative de recalcul des données en arrière-plan.
- L’actualisation au déverrouillage reste disponible lorsque le système maintient le processus de Wal-Asr actif.
- Android et les fabricants peuvent différer ou bloquer les tâches en arrière-plan ; l’heure exacte de leur exécution n’est donc pas garantie.

### 🕌 Horaires de prière & décomptes
- Harmonisation de l’arrondi des minutes restantes entre la carte d’accueil, la liste des horaires et les widgets.
- Réutilisation du formateur partagé pour conserver le même affichage localisé des décomptes.

### 🎨 Stabilité & ergonomie
- Mise à jour plus cohérente des widgets lors des alarmes de rafraîchissement déjà programmées.
- Affichage des températures minimales et maximales du jour dans la carte de l’Observatoire de la Kaaba, avec libellés en français, anglais et arabe.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : passage à la version `1.1.8` (code Android `20`).
- **Synchronisation des versions** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript** : `npm run typecheck`.
- **Validation Android** : compilation Kotlin Gradle.
- **Distribution** : republication Android de la version existante `v1.1.8`, sans changement de version.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.1.8` (code `20`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
