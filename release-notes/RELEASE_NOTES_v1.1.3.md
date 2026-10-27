# 🌟 Wal-Asr v1.1.3 · Une position par défaut enfin cohérente

Cette mise à jour harmonise le lieu utilisé par défaut afin que météo, horaires, éphémérides, marées, bannières et widgets décrivent le même ciel avant la localisation de l’utilisateur.

---

### ☀️ Télémétrie céleste & expérience visuelle
- Alignement de la position de repli de la bannière, des cartes célestes et des widgets sur les coordonnées de Dakar configurées dans l’application.
- Harmonisation des calculs par défaut du Soleil, des éphémérides et des marées avec cette même position.

### 🌦️ Météo & horaires
- Unification des coordonnées par défaut des services météo et de prière avec la ville par défaut des réglages.
- Vérification plus stricte des informations de ville facultatives récupérées depuis le cache GPS des widgets.

### 🎨 Fiabilité & expérience
- Contrôle d’intégration renforcé pour détecter les divergences futures entre réglages, météo, calculs célestes et widgets.
- Mise à jour des dépendances Expo et ajout de la dépendance peer requise `expo-asset`.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : passage à la version `1.1.3` (code Android `15`).
- **Synchronisation des versions** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript stricte** : `npm run typecheck` validé.
- **Validation du projet** : audits globaux, astronomiques, corpus du St Coran et compilation Kotlin exécutés.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.1.3` (code `15`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
