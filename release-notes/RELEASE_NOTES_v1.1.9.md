# Wal-Asr v1.1.9 · Météo et observatoire solaire cohérents

Une mise à jour corrective qui fiabilise les températures affichées, l’état jour/nuit et les horaires de l’observatoire selon le fuseau du lieu.

---

### ☀️ Observatoire solaire & heures locales
- L’état jour/nuit de l’arc et celui du disque solaire utilisent désormais le même seuil apparent de l’horizon.
- Les heures de lever, coucher, transit, crépuscules et les indications « hier/aujourd’hui » sont formatées dans le fuseau du lieu observé, avec prise en charge des changements d’heure.
- Les libellés de l’inclinaison solaire et des canaux NASA SDO sont corrigés et localisés en français, anglais et arabe.

### 🌦️ Données météo & cohérence visuelle
- Les minima/maxima ne sont plus estimés artificiellement à partir de la température actuelle : ils s’affichent uniquement lorsque la prévision journalière est disponible.
- L’unité C/F est conservée dans l’affichage arabe.
- Les espacements et la hauteur de l’icône météo de l’accueil sont harmonisés avec le bloc de l’Observatoire de la Kaaba.

### 🎨 Accessibilité & multilingue
- Maintien des libellés météo et solaires en français, anglais et arabe, avec affichage RTL et chiffres localisés.

---

### Architecture, versioning & déploiement
- **Montée de version applicative** : passage à la version `1.1.9` (code Android `21`).
- **Synchronisation des versions** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript** : `npm run typecheck`.
- **Validation astronomique** : audit du moteur solaire et des calculs astronomiques.
- **Distribution** : publication Android sur GitHub Releases et disponibilité pour Obtainium.

---

### Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.1.9` (code `21`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
