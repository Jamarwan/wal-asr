# Wal-Asr v1.2.5 · Interface plus claire, dans toutes les langues

Cette mise à jour corrige deux détails d’affichage pour rendre les vues lunaire et Always-On plus lisibles, notamment en arabe.

---

### 🌙 Présentation lunaire
- Le titre de la carte des librations dispose désormais de sa propre ligne, évitant qu’il soit comprimé à côté du badge.
- L’alignement du badge suit le sens de lecture de la langue.

### 🎨 Ergonomie & multilingue
- En arabe, les commandes Always-On suivent l’ordre de lecture RTL.
- Les icônes de commande sont placées du côté adapté au sens de lecture; les présentations française et anglaise restent inchangées.
- Dans la carte de pression météo, le libellé et la valeur sont disposés séparément pour éviter le chevauchement avec le chevron sur les écrans étroits.

### 🛠️ Versioning & validation
- Version applicative : `1.2.5` (code Android `27`).
- Métadonnées synchronisées dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et l’affichage des réglages.
- Le typecheck TypeScript, l’audit astronomique et la compilation de l’APK release sont effectués avant publication.
- La publication du tag `v1.2.5` déclenche le workflow de distribution GitHub.

### 📦 Informations sur l’exécutable
| Propriété | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.2.5` (code `27`) |
| **SHA-256** | `1F7C49CDA1D23D852B940B4FFA7370209506D7ADD7FBC52C10E17A06BAB5E865` |
| **Système requis** | Android 7.0+ (Nougat) à Android 15/16 (API 24 à 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 — autonome, sans publicité ni traçage |
