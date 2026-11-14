# Wal-Asr v1.4.1 · Écran de veille en charge et localisation RTL

Fiabilisation de l'affichage de l'écran de veille pendant la charge (Always-On Display / DreamService Android) et prise en charge complète du sens de lecture arabe (RTL).

### Écran de veille pendant la charge (AOD)
- **Horaires nocturnes (Milieu de la nuit & Dernier tiers / Tahajjud)** : suppression du libellé supérieur « PROCHAINE PRIÈRE » / « الصلاة القادمة » sur ces événements qui ne sont pas des prières obligatoires. Le nom de l'horaire et son décompte restent affichés de manière épurée.
- **Sens de lecture arabe (RTL)** : orientation native droite-à-gauche appliquée à l'écran de veille lorsque l'arabe est sélectionné, plaçant naturellement le nom de la prière à droite et le compte à rebours / horaire à gauche.
- **Typographie et chiffres arabes orientaux** : l'horloge géante (`٢٠:٤٧`) et la jauge de batterie (`٨٢ ٪`) adoptent désormais les chiffres arabes orientaux en langue arabe, tout en verrouillant l'ordre chronologique des heures et minutes.
- **Date grégorienne localisée** : la date grégorienne s'affiche désormais dans la langue choisie dans l'application (ex: `الاثنين ٩ نوفمبر ٢٠٢٦` en arabe) au lieu de dépendre de la langue système de l'appareil.

### Version et validation
- Version `1.4.1`, code Android `44`.
- Validation effectuée : `npm run typecheck` et `npm test`.
- La publication du tag déclenche le workflow GitHub de compilation et de distribution; son résultat sera vérifié après le push.

### Informations sur l'exécutable
| Propriété | Valeur |
|---|---|
| Fichier | `walasr.apk` |
| Version | `1.4.1` (code `44`) |
| Système requis | Android 7.0+ (API 24+) |
| Architecture | `arm64-v8a` |
| Licence | GNU GPLv3 |
