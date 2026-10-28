# Wal-Asr v1.3.0 - Une experience arabe et RTL harmonisee

Cette version harmonise l'interface arabe et le sens RTL dans le Coran, les cartes, les reglages et le lecteur audio.

---

### Lecture et ecoute du St Coran
- Le lecteur audio suit la langue choisie : noms de sourates et commandes en francais, anglais ou arabe.
- En arabe, les references utilisent les chiffres arabo-indiens et les commandes de lecture respectent le sens RTL.
- Les boutons precedent/suivant de la notification sont redessines en vectoriel, plus petits et nets, sans reduire leur zone tactile.
- Correction de l'ordre RTL des onglets, des metadonnees et des actions des cartes de versets.
- Les cartes de versets n'affichent plus les traductions francaises ou anglaises en mode arabe; les fenetres et apercus de partage suivent aussi ce mode.
- Les descriptions des douze recitateurs sont disponibles en arabe dans les reglages et le selecteur.
- Les libelles accessibles des commandes des cartes de versets sont localises en arabe.

### Reglages, ergonomie et multilingue
- Harmonisation du sens RTL et des traductions arabes dans les reglages, les cartes du Coran, la Zakat, la boussole et les affichages associes.
- Correction de l'ordre des options dans les reglages de la sphere celeste en arabe.
- Le titre du widget et les noms des themes disposent de libelles arabes coherents, avec les chiffres arabo-indiens.
- Les dates gregoriennes des rubans de concordance du calendrier utilisent aussi les chiffres arabo-indiens en arabe.

---

### Architecture, versioning et deploiement
- Republiée avec les corrections du lecteur : version applicative `1.3.0` (code Android `33`).
- Metadonnees synchronisees dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et l'affichage des reglages.
- Validation TypeScript stricte : `tsc --noEmit`.
- La publication du tag `v1.3.0` declenche le workflow GitHub de compilation et de distribution.

### Informations sur l'executable
| Propriete | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.3.0` (code `33`) |
| **Systeme requis** | Android 7.0+ (Nougat) a Android 15/16 (API 24 a 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 - autonome, sans publicite ni tracage |
