# Wal-Asr v1.3.8 - Temps reel, widget calendrier et jauge de batterie

Rafraichissement plus fin des bannieres, de la carte du ciel et des widgets, nouveau widget calendrier et jauge de batterie sur les ecrans de veille.

### Temps reel
- La carte du ciel meridienne et toutes les bannieres celestes se mettent a jour chaque seconde et se resynchronisent immediatement au retour au premier plan.
- Les widgets Android se redessinent chaque minute (alarme exacte si l'autorisation est accordee, sinon alarme non exacte) ; Android impose un minimum de 30 minutes a la periode automatique native et ne permet pas un redessin a la seconde.
- Les donnees des widgets sont actualisees toutes les 3 minutes, et la banniere des widgets est mise en cache 3 minutes.

### Widgets
- Le widget calendrier affiche maintenant deux cartes cote a cote : SOLAIRE / GREGORIEN et LUNAIRE / HEGIRIEN. Il passe au format 4x2 ; les widgets deja poses peuvent etre a redimensionner ou a reposer.
- Les apercus du selecteur de widgets sont regeneres.

### Ecrans de veille
- La veilleuse systeme (ecran de veille Android) et le mode Always-On de l'application affichent une jauge de batterie en temps reel avec le pourcentage ; elle passe en vert avec un eclair pendant la charge.

### Parametres
- Le texte de la synchronisation des widgets n'indique plus de nombre de widgets.

### Version et validation
- Version `1.3.8` (code Android `41`).
- Validations executees : verification de types TypeScript et compilation Kotlin ; voir aussi le resultat de la publication GitHub.
- La publication du tag `v1.3.8` declenche le workflow GitHub de compilation et de distribution.

### Informations sur l'executable
| Propriete | Valeur |
| :--- | :--- |
| **Fichier** | `walasr.apk` |
| **Version** | `1.3.8` (code `41`) |
| **Systeme requis** | Android 7.0+ (Nougat), API 24+ |
| **Architecture** | `arm64-v8a` |
| **Licence** | GNU GPLv3 |
