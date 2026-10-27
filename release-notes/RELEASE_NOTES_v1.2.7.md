# Wal-Asr v1.2.7 · Un horizon solaire mieux synchronisé

La position du soleil dans la bannière céleste suit plus fidèlement le graphique du terminateur, jusque dans les instants proches de l’horizon.

---

### ☀️ Télémétrie céleste & expérience visuelle
- La bannière actualise la position des astres toutes les 10 secondes, en cohérence avec le graphique du terminateur.
- La position est recalculée dès le retour de l’application au premier plan.
- La projection verticale du soleil tient compte de la hauteur responsive de la bannière et aligne le contact visuel avec l’horizon autour de 2,65° d’altitude.

### 🕌 Calculs astronomiques & orientation sacrée
- Aucun calcul astronomique ni horaire de prière n’est modifié; l’ajustement concerne uniquement la projection visuelle.

### 🎨 Thèmes, ergonomie & multilingue
- Aucun changement de thème ou de traduction.

### 🛠️ Architecture, versioning & déploiement
- Montée de version applicative : `1.2.7` (code Android `29`).
- Métadonnées synchronisées dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et l’affichage des réglages.
- Validation TypeScript stricte : `tsc --noEmit`.
- La publication du tag `v1.2.7` déclenche le workflow GitHub de compilation et de distribution.

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.2.7` (code `29`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — autonome, sans publicité ni traçage |
