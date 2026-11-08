# Wal-Asr v1.4.0 · Précision des phases lunaires et météo nocturne

Correction du rendu de la phase lunaire dans les cartes météo et fiabilisation des calculs d'illumination.

### Phase lunaire et météo
- Correction de l'affichage de l'icône de phase lunaire en météo actuelle (« Maint. », carte météo principale et observatoire de la Kaaba) : la priorité absolue est désormais donnée à l'angle astronomique exact (`phaseAngle`), éliminant l'anomalie d'interprétation des fractions d'illumination proches de la Nouvelle Lune.
- Harmonisation complète du rendu visuel entre l'instant présent et les prévisions horaires (24h).

### Version et validation
- Version `1.4.0`, code Android `43`.
- Validation effectuée : `npm run typecheck` et `npm test`.
- La publication du tag déclenche le workflow GitHub de compilation et de distribution; son résultat sera vérifié après le push.

### Informations sur l'exécutable
| Propriété | Valeur |
|---|---|
| Fichier | `walasr.apk` |
| Version | `1.4.0` (code `43`) |
| Système requis | Android 7.0+ (API 24+) |
| Architecture | `arm64-v8a` |
| Licence | GNU GPLv3 |