# 🌟 Wal-Asr v1.0.6 · Planisphère préservé et bannières célestes harmonisées

Une expérience céleste plus cohérente : cartes mondiales conservées dans leur cadrage complet, repère lunaire visible et bannières de widgets harmonisées sans étirer les astres.

---

### ☀️ Télémétrie céleste & expérience visuelle
- Harmonisation des bannières Dashboard et Céleste : même hauteur de 146 dp et affichage sur toute la surface prévue, avec les proportions du Soleil et de la Lune préservées.
- Conservation du planisphère complet lors de l’affichage du repère lunaire, sans zoomer la carte ; près du bord, un indicateur permet de repérer la position réelle de la Lune.
- Amélioration de la gestion des images satellite : nouvel essai avec un produit alternatif et indication visible lorsque les tuiles ne peuvent pas être chargées.

### 🕌 Calculs astronomiques & orientation sacrée
- Ajustement de l’affichage des corps célestes dans les bannières pour éviter leur étirement lors du rendu des widgets.
- Les coordonnées réelles de la Lune restent indépendantes de la position adaptée de son repère à l’écran.

### 🎨 Thèmes, ergonomie & multilingue
- Amélioration de la lisibilité de l’indication d’indisponibilité des images satellite sur les cartes célestes.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : version `1.0.6` (code `7`).
- **Version synchronisée** dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et l’affichage des paramètres.
- **Validation TypeScript stricte** : `tsc --noEmit`.
- **Distribution** : publication GitHub et compatibilité avec Obtainium.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.6` (Code `7`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — autonome, sans publicité ni traçage |
