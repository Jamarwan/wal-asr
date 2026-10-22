# 🌟 Wal-Asr v1.0.7 · Ta’āmud solaire plus fidèle

Une lecture plus cohérente du passage solaire près du zénith de la Kaaba, avec des mesures, illustrations et indications de visibilité mieux accordées.

---

### ☀️ Télémétrie céleste & expérience visuelle
- Les schémas du gnomon et de l’ombre reflètent mieux la longueur calculée ; une ombre quasi imperceptible n’est plus représentée comme un trait important.
- La carte de visibilité représente les positions sur toute la distance angulaire jusqu’à l’antipode.
- Le fond dégradé du schéma du gnomon est rétabli.

### 🕌 Calculs astronomiques & orientation sacrée
- Les textes décrivent désormais le Ta’āmud comme le rapprochement annuel maximal du Soleil au zénith, et qualifient l’alignement de l’ombre d’approximatif.
- Les situations où le Soleil est sous l’horizon sont distinguées de celles où une ombre directe est observable.
- Les valeurs astronomiques de substitution en cas d’échec de calcul ont été supprimées pour éviter d’afficher des mesures fictives.
- La sélection du cycle annuel se base sur les instants calculés des événements, et non sur une date limite fixe.

### 🎨 Thèmes, ergonomie & multilingue
- Les explications du phénomène ont été harmonisées en français, anglais et arabe.
- Les vues de la journée conservent les cas sans lever ou coucher, notamment en région polaire.
- L’onglet Lune s’affiche sans délai artificiel et conserve son état après sa première ouverture ; ses données locales réutilisent les éphémérides actualisées par l’application.
- L’horloge astronomique détaillée s’actualise pendant que l’onglet est visible et se recale immédiatement à son retour.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : version `1.0.7` (Code `8`).
- **Synchronisation dynamique intégrale** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript stricte** : `tsc --noEmit`.
- **Distribution** : publication GitHub et compatibilité avec Obtainium.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.0.7` (Code `8`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — autonome, sans publicité ni traçage |
