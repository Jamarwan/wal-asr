# Wal-Asr v1.3.7 - Localisation et premier lancement

Corrections de la localisation GPS et du premier lancement apres une reinstallation.

### Localisation
- Reglages > Lieu ne reste plus bloque sur « Acquisition des signaux satellites GNSS en cours... » : l'etat de l'autorisation est lu avant toute demande.
- Les appels de localisation ont desormais des delais maximaux ; en cas d'echec, un message d'erreur s'affiche.
- L'acquisition GPS n'est plus relancee en boucle a chaque nouvelle position.
- Si le nom du lieu ne peut pas etre determine, la position reste utilisable sous le nom « Position actuelle ».

### Premier lancement
- La sauvegarde automatique Android est desactivee, afin que l'assistant de bienvenue s'affiche apres une reinstallation au lieu de restaurer d'anciens reglages. Une sauvegarde deja stockee par Google peut encore etre restauree une fois.

### Notifications
- Les journaux de diagnostic indiquent maintenant quelles notifications n'ont pas pu etre planifiees. Aucun changement de comportement.

### Version et validation
- Version `1.3.7` (code Android `40`).
- Validations executees : voir le resultat de la publication GitHub.
- La publication du tag `v1.3.7` declenche le workflow GitHub de compilation et de distribution.

### Informations sur l'executable
| Propriete | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.3.7` (code `40`) |
| **Systeme requis** | Android 7.0+ (Nougat), API 24+ |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 |
