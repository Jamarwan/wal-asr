# Wal-Asr v1.3.0 - Une experience arabe et RTL harmonisee

Cette version rend l'affichage des versets et les reglages plus coherents lorsque l'application est utilisee en arabe.

---

### Lecture et ecoute du St Coran
- Correction de l'ordre RTL des onglets, des metadonnees et des actions des cartes de versets.
- Les cartes de versets n'affichent plus les traductions francaises ou anglaises en mode arabe; les fenetres et apercus de partage suivent aussi ce mode.
- Les descriptions des douze recitateurs sont disponibles en arabe dans les reglages et le selecteur.
- Les libelles accessibles des commandes des cartes de versets sont localises en arabe.

### Reglages, ergonomie et multilingue
- Correction de l'ordre des options dans les reglages de la sphere celeste en arabe.
- Le titre du widget et les noms des themes disposent de libelles arabes coherents, avec les chiffres arabes-indicatifs.

---

### Architecture, versioning et deploiement
- Montee de version applicative : `1.3.0` (code Android `32`).
- Metadonnees synchronisees dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et l'affichage des reglages.
- Validation TypeScript stricte : `tsc --noEmit`.
- La publication du tag `v1.3.0` declenche le workflow GitHub de compilation et de distribution.

### Informations sur l'executable
| Propriete | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.3.0` (code `32`) |
| **Systeme requis** | Android 7.0+ (Nougat) a Android 15/16 (API 24 a 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 - autonome, sans publicite ni tracage |
