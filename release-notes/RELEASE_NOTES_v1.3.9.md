# Wal-Asr v1.3.9 · Ciel en direct et précision astronomique

Améliorations de la carte du ciel en temps réel et fiabilisation des coordonnées et horaires astronomiques.

### Ciel et observations
- L'horloge de la carte du ciel est calée sur les changements de seconde et s'arrête lorsque l'onglet du tableau de bord n'est plus actif.
- Les positions restent actualisées chaque seconde; les calculs des transits, des trajectoires et des coordonnées stellaires sont répartis selon leur cadence utile.
- Les hauteurs apparentes évoluent sans saut près de l'horizon. Les coordonnées en degrés, minutes et secondes sont arrondies correctement.
- Les horaires du crépuscule et du coucher respectent le fuseau observé, y compris les changements d'heure, et évitent les plages horaires vides aux latitudes polaires.

### Version et validation
- Version `1.3.9`, code Android `42`.
- Validation effectuée : `npm run typecheck` et `npm test` (32 tests réussis).
- La publication du tag déclenche le workflow GitHub de compilation et de distribution; son résultat sera vérifié après le push.

### Informations sur l'exécutable
| Propriété | Valeur |
|---|---|
| Fichier | `walasr.apk` |
| Version | `1.3.9` (code `42`) |
| Système requis | Android 7.0+ (API 24+) |
| Architecture | `arm64-v8a` |
| Licence | GNU GPLv3 |
