# Wal-Asr v1.3.4 - Carte Terre & Terminateur plus lisible

Cette version corrige l'affichage de la carte « Vue Terre & Terminateur » et nettoie l'onboarding.

---

### Carte Terre & Terminateur
- Correction d'un bandeau vertical parasite : le tracé du crepuscule civil presentait une discontinuite lorsque le Soleil se trouvait dans l'hemisphere sud. Le halo est maintenant continu.
- Les continents sont plus lisibles : l'opacite de la couche satellite infrarouge passe de 85 % a 50 %.
- Les zones polaires non couvertes par les images satellite (au-dela de 85,05 degres de latitude) sont comblees par une bande neutre, a la place d'une ligne bleue visible en bas de la carte.

### Onboarding
- Nettoyage interne d'un etat inutilise du son d'adhan, sans changement de comportement.

---

### Version et validation
- Version `1.3.4` (code Android `37`).
- Validations executees : `npm test` (18 tests) et `tsc --noEmit`.
- Le rendu de la carte a ete controle visuellement sur un appareil Android.
- La publication du tag `v1.3.4` declenche le workflow GitHub de compilation et de distribution.

### Informations sur l'executable
| Propriete | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.3.4` (code `37`) |
| **Systeme requis** | Android 7.0+ (Nougat) a Android 15/16 (API 24 a 36) |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 - autonome, sans publicite ni tracage |
