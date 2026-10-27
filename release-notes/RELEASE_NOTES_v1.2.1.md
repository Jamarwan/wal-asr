# Wal-Asr v1.2.1 · Midi solaire clairement indiqué

Cette mise à jour clarifie l’affichage du transit solaire et renforce la cohérence de l’heure de Dhouhr.

---

### ☀️ Repères solaires & horaires de prière
- Le passage du Soleil au méridien local est nommé « transit méridien », sans le confondre avec un zénith qui ne se produit pas partout.
- Dhouhr est arrondi à la minute supérieure après l’ajustement configuré, afin que l’heure affichée ne précède pas la marge de calcul.

### 🕰️ Rapports & heure locale
- Les rapports de concordance indiquent clairement que l’heure du transit est l’heure locale du lieu observé.
- Les explications françaises, anglaises et arabes sont harmonisées et évitent les affirmations juridiques excessivement générales.

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : passage à la version `1.2.1` (code Android `23`).
- **Synchronisation des versions** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript** : `npm run typecheck` validé.
- **Validation astronomique** : audit astronomique 24/24 et audit d’intégration 39 contrôles réussis, sans avertissement ni échec (4 contrôles ignorés).
- **Distribution** : publication Android par GitHub Releases et disponibilité pour Obtainium après réussite du workflow.

---

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.2.1` (code `23`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
