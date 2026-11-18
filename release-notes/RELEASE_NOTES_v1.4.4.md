# Wal-Asr v1.4.4 · Widgets synchronisés aux crépuscules

Correction de l'affichage des widgets à base de bannière céleste (Céleste et Tableau de bord) pendant l'aube et le crépuscule : les astres et les nuages réels restent visibles et la bannière est actualisée plus souvent lorsque les couleurs changent vite.

### Widgets (Céleste et Tableau de bord)
- **Astres et nuages conservés aux crépuscules** : le widget n'affiche plus, pendant quelques minutes avant le lever et après le coucher du Soleil, un fond de ciel de secours avec des étoiles fictives à la place des vrais astres et des vrais nuages. L'état jour/nuit du widget est désormais aligné sur celui de l'application.
- **Hauteur du Soleil exacte** : le widget utilise la hauteur du Soleil calculée par l'application. L'estimation à partir des horaires de prière ne sert plus que de repli lorsque la position est inconnue.
- **Actualisation accélérée aux crépuscules** : lorsque le Soleil est proche de l'horizon (environ 1 h 15 à l'aube et au coucher), la bannière du widget est régénérée toutes les 5 minutes au plus. Le reste de la journée, la cadence habituelle est conservée pour préserver la batterie.

### Version et validation
- Version `1.4.4`, code Android `47`.
- Validation à effectuer : `npx tsc --noEmit` et compilation de l'APK Android (modifications Kotlin des widgets).
- La publication du tag déclenche le workflow GitHub de compilation et de distribution; son résultat sera vérifié après le push.

### Informations sur l'exécutable
| Propriété | Valeur |
|---|---|
| Fichier | `walasr.apk` |
| Version | `1.4.4` (code `47`) |
| Système requis | Android 7.0+ (API 24+) |
| Architecture | `arm64-v8a` |
| Licence | GNU GPLv3 |
