# Wal-Asr v1.2.0 · L'heure juste, partout

Les calendriers et horaires de Wal-Asr suivent désormais le fuseau réel du lieu observé, y compris lors des changements d'heure.

---

### 🕌 Prières, calendrier & notifications
- Les horaires de prière, le jour de la semaine et la navigation des calendriers sont calculés et affichés selon la date civile du lieu.
- Les notifications et les widgets utilisent les jours locaux et tiennent compte des transitions entre heure d'hiver et heure d'été.
- Les appels historiques sans fuseau explicite conservent leur comportement basé sur le fuseau de l'appareil.

### ☀️ Soleil, Lune & observation céleste
- Les affichages solaires, lunaires, Ta’amud et les rapports d'observation utilisent le fuseau de la localisation.
- Les dates et heures des événements restent cohérentes aux frontières de jour et lors des changements de fuseau saisonniers.
- Les rapports de visibilité du croissant affichent les heures locales de l'événement au lieu d'appliquer un décalage fixe.

### 🌍 Localisation & cohérence
- Le fuseau IANA de la ville ou de la position météo correspondante est transmis aux composants qui affichent les heures et dates.
- Les ajustements locaux préexistants de l'expérience des prières et des widgets sont conservés.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : passage à la version `1.2.0` (code Android `22`).
- **Synchronisation des versions** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript** : `npm run typecheck` validé.
- **Validation astronomique** : audit astronomique 24/24 et audit d'intégration 40 contrôles réussis, sans avertissement ni échec.
- **Compilation Android** : compilation Kotlin validée.
- **Distribution** : publication Android sur GitHub Releases et disponibilité pour Obtainium.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.2.0` (code `22`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
