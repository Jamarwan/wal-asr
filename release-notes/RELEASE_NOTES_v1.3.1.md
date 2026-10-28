# Wal-Asr v1.3.1 - Lecture fiable depuis la notification

Cette version fiabilise le lecteur audio du Coran lorsque les commandes sont utilisees depuis la notification Android.

---

### Lecture audio et notification
- Correction du fonctionnement des commandes precedent, lecture/pause et suivant depuis la notification.
- Utilisation des commandes natives Media3 pour une meilleure compatibilite avec les controles systeme Android.
- Conservation d'une zone tactile confortable et d'un affichage clair des commandes.

### Stabilite et ergonomie
- Amelioration de la continuite de lecture lorsque l'application est en arriere-plan.
- Aucun changement requis pour les recitations, les langues ou les reglages existants.

---

### Architecture, versioning et deploiement
- Montee de version applicative : version `1.3.1` (code Android `34`).
- Metadonnees synchronisees dans `app.json`, `package.json`, `package-lock.json`, `android/app/build.gradle` et l'affichage des reglages.
- Validation TypeScript stricte : `tsc --noEmit`.
- La publication du tag `v1.3.1` declenche le workflow GitHub de compilation et de distribution.

### Informations sur l'executable
| Propriete | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.3.1` (code `34`) |
| **Systeme requis** | Android 7.0+ (Nougat) a Android 15/16 (API 24 a 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 - autonome, sans publicite ni tracage |
