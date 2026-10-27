# 🌟 Wal-Asr v1.2.2 · Météo et ciel en harmonie

Une lecture météo et astronomique plus cohérente, plus claire sur ses sources et adaptée à l’heure réelle de votre lieu.

---

### ☀️ Repères solaires & optique atmosphérique
- Les hauteurs géométrique et apparente du Soleil sont distinguées pour éviter une réfraction appliquée deux fois.
- Les données solaires indiquent clairement qu’elles proviennent du moteur astronomique embarqué, et non de JPL Horizons.
- Les métriques solaires et atmosphériques affichent des valeurs indisponibles ou de référence lorsque les données nécessaires manquent.

### 🌦️ Météo, marées & heure locale
- Les heures et dates des marées suivent le fuseau de la localisation, y compris les changements de jour et d’heure saisonnière.
- L’indice de marée est présenté comme un indice astronomique relatif, sans le confondre avec le coefficient officiel d’un port.
- La pression locale, la pression ramenée au niveau de la mer et la provenance des estimations météo sont clarifiées.
- Les prévisions horaires et les calculs des marées évitent les mises à jour inutiles.

### 🎨 Expérience & langues
- Les libellés de météo, d’optique et de marées sont harmonisés en français, anglais et arabe.
- Les unités de température restent visibles dans les rendus localisés.

---

### 🛠️ Architecture, versioning & déploiement
- **Montée de version applicative** : passage à la version `1.2.2` (code Android `24`).
- **Synchronisation dynamique intégrale** : alignement dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et `SettingsModal.tsx`.
- **Validation TypeScript stricte** : `npm run typecheck` validé à 0 erreur.
- **Validation astronomique** : audit astronomique 24/24 et audit d’intégration 40 contrôles réussis, sans avertissement ni échec (3 contrôles ignorés).
- **Distribution** : publication Android par GitHub Releases et disponibilité pour Obtainium après réussite du workflow.

---

### 📦 Informations sur l'exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.2.2` (code `24`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — 100% autonome, sans publicité, sans traçage |
