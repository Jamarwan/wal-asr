# Wal-Asr v1.2.9 · Le lecteur du St Coran à portée de notification

Retrouvez les commandes essentielles du lecteur du St Coran directement dans le lecteur média Android, sans devoir rouvrir l’application.

---

### 📖 Lecture & écoute du St Coran
- La notification média propose exactement trois commandes : verset précédent, lecture/pause et verset suivant.
- Les commandes de changement de verset utilisent la même navigation que le lecteur intégré.
- Le lecteur et sa pochette thématique restent réservés aux sessions de lecture audio actives.

### 🎨 Thèmes, ergonomie & multilingue
- L’illustration du St Coran conserve le thème choisi, y compris les variantes claires.
- La formulation « St Coran » est harmonisée dans les informations et avertissements du lecteur.

---

### 🛠️ Architecture, versioning & déploiement
- Montée de version applicative : `1.2.9` (code Android `31`).
- Métadonnées synchronisées dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et l’affichage des réglages.
- Correctif natif d’Expo Audio appliqué automatiquement après installation des dépendances.
- Validation TypeScript stricte : `tsc --noEmit`.
- La publication du tag `v1.2.9` déclenche le workflow GitHub de compilation et de distribution.

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.2.9` (code `31`) |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — autonome, sans publicité ni traçage |
