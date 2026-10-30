# Wal-Asr v1.3.5 - Conditions d'observation plus claires

Les cartes d'observation distinguent maintenant clairement une estimation meteorologique d'une observation directe du ciel.

### Conditions d'observation
- Le titre « Conditions d'observation » remplace « Observation celeste » dans les cartes Kaaba, meteo et ephemerides.
- Une note discrete sous les indicateurs precise que l'evaluation est basee sur les donnees meteo et un modele, et qu'il ne s'agit pas d'une mesure directe du ciel.
- Les libelles sont disponibles en francais, anglais et arabe.

### Version et validation
- Version `1.3.5` (code Android `38`).
- Validations executees : `npm test` (18 tests) et `tsc --noEmit`.
- La publication du tag `v1.3.5` declenche le workflow GitHub de compilation et de distribution.

### Informations sur l'executable
| Propriete | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.3.5` (code `38`) |
| **Systeme requis** | Android 7.0+ (Nougat), API 24+ |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 |
