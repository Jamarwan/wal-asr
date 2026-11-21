# Wal-Asr v1.4.6 · Saisie d'une date précise et conversion grégorien ⇄ hégirien

Le calendrier de l'accueil permet désormais de saisir directement une date, grégorienne ou hégirienne, et d'afficher son équivalent dans l'autre calendrier.

### Calendrier
- **Bouton de saisie de date** : un nouveau bouton, placé à côté du réglage ±1j, ouvre une fenêtre « Aller à une date ». Lorsque la date affichée est celle du jour, il indique la date au format JJ/MM/AAAA; sur une autre date, il se réduit à l'icône pour laisser la place au bouton « Aujourd'hui ».
- **Deux calendriers de saisie** : choix entre **Grégorien** et **Hégirien**, avec trois champs (jour, mois, année). Les champs sont préremplis avec la date actuellement affichée.
- **Équivalence en direct** : pendant la saisie, l'application affiche la date correspondante dans l'autre calendrier (par exemple « 11 Joumada ath-Thania 1448 » pour le 21 novembre 2026, ou « Samedi 21 novembre 2026 » pour la date hégirienne saisie).
- **Conversion inverse hégirien → grégorien** : nouvelle fonction de calcul `hijriToGregorian`, fondée sur le même calendrier d'Oumm al-Qura que le reste de l'application, avec la longueur réelle de chaque mois (29 ou 30 jours).
- **Validation des dates** : une date inexistante (par exemple 31 février, ou 30 d'un mois hégirien de 29 jours) est signalée et le bouton « Afficher » reste inactif.
- **Plage prise en charge** : du 11 septembre 2018 (1er Mouharram 1440) à la fin de l'année hégirienne 1455. Hors de cette plage, un message indique les bornes.
- **Affichage de la date choisie** : « Afficher » met à jour d'un coup les cartes Grégorien / Hégirien, la semaine en cours, le numéro de semaine et la concordance mois par mois ou année par année.
- Disponible en français, en anglais et en arabe (chiffres arabes et sens d'écriture inversé).

### Fonctionnement interne
- La détermination automatique de la méthode de calcul, du madhhab et de la règle de haute latitude selon le lieu est extraite dans un fichier dédié (`prayerProfile`). Son comportement dans l'application est inchangé; il est partagé avec le site web.

### Version et validation
- Version `1.4.6`, code Android `49`.
- Validation à effectuer : `npx tsc --noEmit`, puis essai de la saisie de date dans les deux sens (grégorien → hégirien et hégirien → grégorien) en français et en arabe, avec une date valide, une date inexistante et une date hors plage.
- La publication du tag déclenche le workflow GitHub de compilation et de distribution; son résultat sera vérifié après le push.

### Informations sur l'exécutable
| Propriété | Valeur |
|---|---|
| Fichier | `walasr.apk` |
| Version | `1.4.6` (code `49`) |
| Système requis | Android 7.0+ (API 24+) |
| Architecture | `arm64-v8a` |
| Licence | GNU GPLv3 |
