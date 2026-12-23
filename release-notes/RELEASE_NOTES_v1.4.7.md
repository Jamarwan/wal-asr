# Wal-Asr v1.4.7 · Globe terrestre entier et améliorations de l'écran de veille (AOD)

Correctifs d'affichage et de fiabilité pour la vue Terre (DSCOVR/EPIC), la barre de contrôle de la veilleuse OLED et l'écran de veille système Android.

### Observatoire solaire & Terre
- **Globe entier** : dans l'onglet « Terre vue du Soleil », l'image NASA DSCOVR (EPIC) était agrandie de 25 % dans un cadre de 246 px qui rognait l'excédent, ce qui coupait le globe sur ses quatre côtés. L'agrandissement est supprimé : le disque terrestre s'affiche maintenant en entier, centré dans son cadre.
- Nettoyage du code lié (style `earthPhotoScaled` et variable `isRealEpicFrame`, devenus inutiles).

### Écran de veille (AOD)
- **Barre de boutons sous la barre d'état** : « Normal », « Sec : ON/OFF » et « Quitter » se placent désormais sous la zone sûre réelle de l'écran. Certains systèmes (MIUI, appareils à encoche) affichent la barre d'état malgré le masquage demandé par l'application, et la hauteur lue auparavant était trop faible, d'où le chevauchement.
- Le décalage vaut la plus grande valeur entre la zone sûre de l'écran, la hauteur de la barre d'état et 24 dp, plus 16 dp de marge. Le comportement sur les appareils sans encoche est inchangé.
- **Déclenchement automatique si le chargeur est déjà branché** : lorsque l'option « Activer au branchement du chargeur » est activée, l'application vérifie aussi l'état de charge au démarrage et au retour au premier plan (et plus uniquement à l'instant du branchement), sans rouvrir la veilleuse en boucle si elle a été fermée manuellement pendant la même charge.
- **Luminosité de l'écran de veille système Android (`WalAsrDreamService`)** : utilise désormais une luminosité de fenêtre modérée (`0.18f` avec `setScreenBright(true)`) afin de rester lisible sur les écrans LCD, où `setScreenBright(false)` ramenait le rétroéclairage au minimum. *(Note : sur Xiaomi MIUI/HyperOS, les autorisations système « Afficher sur l'écran de verrouillage » et « Ouvrir de nouvelles fenêtres en arrière-plan » restent requises pour que l'écran de veille système s'affiche au-dessus du verrouillage.)*

### Version et validation
- Version `1.4.7`, code Android `50`.
- Validations exécutées : `npm run typecheck` (`tsc --noEmit`), `./gradlew :app:compileDebugKotlin` et `git diff --check`.
- La publication du tag `v1.4.7` déclenche le workflow GitHub Actions de compilation et de distribution; son résultat sera vérifié après le push.

### Informations sur l'exécutable
| Propriété | Valeur |
|---|---|
| Fichier | `walasr.apk` |
| Version | `1.4.7` (code `50`) |
| Système requis | Android 7.0+ (API 24+) |
| Architecture | `arm64-v8a` |
| Licence | GNU GPLv3 |
