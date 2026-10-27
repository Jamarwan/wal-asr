---
name: walasr-release-publish
description: >-
  Pilote une release Wal-Asr de bout en bout : qualification des changements,
  incrémentation cohérente des versions, notes publiques, validations, commit
  conventionnel, tag annoté, push sûr de main et du tag, puis vérification
  effective du workflow GitHub Actions et des assets publiés.
---

# Wal-Asr Release & Publish

Protocole de référence pour préparer, valider, commiter, taguer, pousser et vérifier une version publique de Wal-Asr. Le dépôt est `Jamarwan/wal-asr`; la branche de publication est `main`, le remote attendu est `origin` et le workflow de distribution est `.github/workflows/release.yml`.

Ce skill n'autorise jamais à annoncer une release comme publiée avant d'avoir vérifié son workflow et sa page GitHub Releases. Le push d'un tag ne constitue que le déclenchement de la publication.

## Quand l'utiliser

- L'utilisateur demande une release, une nouvelle version, un tag, un commit/push de release ou la publication d'un APK.
- L'utilisateur demande de créer, réparer ou documenter le processus de publication.
- Une modification des numéros `versionName`, `versionCode` ou des notes de version est nécessaire.

## Règles essentielles

### Portée publique et confidentialité

- Les notes et le message de commit de release s'adressent aux utilisateurs et mainteneurs de distribution.
- Ne pas inclure d'étude exploratoire interne, benchmark confidentiel, comparaison de méthodes non destinée au public, donnée privée, secret, contenu local d'environnement ou rapport de développement.
- Ne jamais afficher, copier ou commiter de secret, keystore, mot de passe, token, `.env`, fichier de signature ou donnée d'identification.
- Ne pas présenter les changements internes comme une fonctionnalité utilisateur.
- Le workflow actuel peut préparer des documents PDF publics en plus de l'APK. Vérifier la configuration et la portée des fichiers inclus; ne jamais y ajouter une étude interne ou un document non approuvé.

### Sécurité Git

- Confirmer le checkout racine, la branche `main`, le remote, le statut, le commit de départ et l'état de synchronisation avant toute mutation.
- Ne jamais exécuter `git add .`, `git add -A`, un commit interactif, un `git push --force`, ni supprimer/recréer un tag publié.
- Examiner et ajouter les fichiers explicitement; ne pas inclure les modifications préexistantes non liées à la release.
- En cas de conflit, divergence, tag déjà présent, mauvais checkout ou fichiers inattendus, s'arrêter et demander une décision.
- Ne pas amender un commit; ajouter un nouveau commit correctif si nécessaire.
- Le commit de release contient le trailer obligatoire :
  `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`

## Choisir la version

Respecter SemVer et les versions déjà publiées :

- **Patch** `X.Y.(Z+1)` : corrections, fiabilité, accessibilité et améliorations compatibles.
- **Minor** `X.(Y+1).0` : fonctionnalités utilisateur compatibles.
- **Major** `(X+1).0.0` : changement incompatible ou rupture majeure.
- L'`android.versionCode` doit être strictement supérieur à tout code déjà distribué. L'incrémenter d'au moins 1.
- Avant de choisir, comparer `package.json`, les tags locaux/distants, le dernier commit et les versions de la release précédente.
- Si plusieurs versions raisonnables sont possibles et que cela change le niveau de rupture, demander à l'utilisateur. Sinon, choisir le plus petit incrément qui représente correctement les changements.

## Fichiers à aligner

Pour chaque release, synchroniser ces cinq emplacements :

| Fichier | Valeur |
|---|---|
| `package.json` | `version` |
| `package-lock.json` | version racine et `packages[""].version` |
| `app.json` | `expo.version` et `expo.android.versionCode` |
| `android/app/build.gradle` | `versionName` et `versionCode` |
| `src/components/SettingsModal.tsx` | version de secours utilisée par l'interface |

Vérifier également les autres références en dur trouvées par recherche de la version précédente. Ne pas modifier des versions de dépendances sans rapport.

## Notes de version

Créer `release-notes/RELEASE_NOTES_vX.Y.Z.md` avant le commit. Les notes doivent :

- être exactes, concises, utiles et destinées aux utilisateurs;
- résumer uniquement les changements effectivement livrés;
- présenter les limites connues sans promettre une précision absolue;
- préciser la version Android et son code;
- ne contenir aucun résultat de validation qui n'a pas été obtenu;
- ne pas affirmer que GitHub Actions, la signature APK, la publication ou la distribution Obtainium a réussi avant vérification.

Structure recommandée :

```markdown
# 🌟 Wal-Asr vX.Y.Z · Titre utilisateur

Résumé de la valeur apportée.

### Expérience et fiabilité
- Changements perceptibles par les utilisateurs.

### Accessibilité, langues et performances
- Changements applicables et vérifiés.

### Version et validation
- Version X.Y.Z, code Android N.
- Validations réellement exécutées.

### Informations sur l'exécutable
| Propriété | Valeur |
|---|---|
| Fichier | `walasr.apk` |
| Version | X.Y.Z (code N) |
| Système requis | Consulter la configuration Android vérifiée |
| Architecture | Consulter les ABI réellement configurées |
| Licence | GNU GPLv3 |
```

Ne pas recopier mécaniquement des caractéristiques anciennes : confirmer SDK min, ABI, nom de fichier et licence dans la configuration réelle.

## Procédure complète

### 1. Contrôle du checkout et de l'état Git

À la racine du dépôt :

```powershell
git rev-parse --show-toplevel
git branch --show-current
git status -sb
git log -1 --oneline
git remote -v
git fetch origin main --tags
git status -sb
```

Vérifier que le checkout ciblé est bien le checkout principal de `Jamarwan/wal-asr`, que la branche est `main`, que le remote `origin` est le dépôt attendu et que la branche n'a pas divergé. Inventorier tous les changements un par un. Ne pas inclure de modifications sans rapport. Si le worktree est sale avec des changements tiers ou d'origine incertaine, s'arrêter avant la préparation de release.

### 2. Examiner les changements et déterminer la version

Lire les diffs complets, vérifier les nouveaux fichiers et exclure les caches, résultats temporaires, secrets et documents internes. Comparer les versions et tags locaux/distants. Sélectionner la nouvelle version, vérifier que le tag cible n'existe nulle part et que le code Android respecte la monotonie.

Les scripts d'audit susceptibles de générer des rapports doivent être suivis d'un contrôle Git; restaurer uniquement les rapports générés par ce contrôle si leur contenu initial était propre, sans jamais supprimer les modifications utilisateur.

### 3. Mettre à jour versions et notes

Aligner les cinq emplacements décrits ci-dessus. Mettre à jour toute version de secours associée. Ajouter les notes publiques. Comparer ensuite les valeurs à l'aide de lectures et recherches ciblées; valider le JSON :

```powershell
node -e "const p=require('./package.json'), a=require('./app.json'), l=require('./package-lock.json'); console.log({package:p.version,lock:l.version,lockRoot:l.packages[''].version,expo:a.expo.version,code:a.expo.android.versionCode})"
```

Les versions package/lock/Expo/Gradle doivent correspondre et le code Android doit être cohérent.

### 4. Pré-flight et tests

Exécuter les validations adaptées aux changements. Base minimale :

```powershell
npm run typecheck
git diff --check
```

Pour une release Android, compiler au minimum la variante ou les composants touchés. Pour la validation de distribution, lancer `assembleRelease` si le dépôt et les secrets locaux permettent une compilation signée; ne pas exposer les secrets et ne pas installer l'APK sur un appareil sans demande. L'action GitHub reste la validation officielle de la compilation/signature de distribution.

Si les icônes ou assets de marque ont changé, utiliser leur skill/générateur officiel et vérifier son diff. Ne pas régénérer des assets sans changement qui le justifie.

Avant le staging :

```powershell
git diff --check
git status --short
git diff --stat
```

Vérifier manuellement que les notes ne contiennent que des affirmations établies et que le diff n'introduit aucun secret ou binaire inattendu.

### 5. Staging explicite et commit

Ajouter chaque fichier intentionnellement modifié par chemin, y compris les versions, sources, tests, documentation pertinente, skill demandé, workflow/script nécessaire et notes. Ne jamais utiliser un staging global.

```powershell
git add <chemin-explicite-1> <chemin-explicite-2>
git diff --cached --check
git diff --cached --stat
git diff --cached
```

Vérifier le staging entier avant de commiter. Puis :

```powershell
git commit -m "chore(release): prepare Wal-Asr vX.Y.Z (code N)"
```

Ajouter le trailer `Co-authored-by` indiqué plus haut à la fin du message. Vérifier l'identité, le contenu et l'absence de fichiers restés hors staging qui étaient demandés.

### 6. Tag annoté

Vérifier le worktree propre, le tag absent localement et à distance, et les versions alignées; puis créer un tag annoté pointant sur le commit de release :

```powershell
git tag -a vX.Y.Z -m "Wal-Asr vX.Y.Z"
git show --no-patch --decorate HEAD
git cat-file -t vX.Y.Z
git rev-list -n 1 vX.Y.Z
```

Le type doit être `tag` et le commit ciblé doit être exactement `HEAD`. Un tag déjà publié est immuable; ne jamais le déplacer pour corriger une erreur.

### 7. Pousser sans force

Le script `scripts/publish-release.ps1` est un garde-fou de push, pas un outil de staging, commit ou création de tags. Il refuse un worktree non propre, une autre branche, un tag léger, une divergence, un tag déjà distant ou un désaccord avec `package.json`. Exécuter depuis le checkout principal après avoir créé le commit et le tag annoté :

```powershell
powershell -ExecutionPolicy Bypass -File scripts/publish-release.ps1 -Tag vX.Y.Z
```

Le script effectue un fetch, vérifie les invariants et pousse `HEAD` vers `origin/main` ainsi que le tag explicitement. Il ne force jamais. Si le push échoue, vérifier l'état distant avant de réessayer; ne pas créer un second tag ou contourner une divergence sans résolution.

Le tag déclenche `.github/workflows/release.yml`. Ce workflow compile l'APK Android signé, produit les assets et crée/actualise la GitHub Release. Le script ne prétend pas que ces étapes sont terminées.

### 8. Vérifier la publication effective

Après le push, vérifier les faits distants :

1. `main` distant contient le commit de release.
2. `vX.Y.Z` existe à distance et pointe sur ce commit.
3. Le workflow déclenché par ce tag est terminé avec succès.
4. La GitHub Release `vX.Y.Z` est publiée et contient les notes et les assets attendus, notamment `walasr.apk` et son SHA-256.
5. Si un asset est manquant, invalide ou ancien, ne pas annoncer la publication comme réussie. Diagnostiquer et publier une correction en conservant l'immutabilité du tag.

Dans `.github/workflows/release.yml`, l'APK fraîchement généré sous `android/app/build/outputs/apk/release/` doit être préféré à tout ancien `builds/walasr.apk`; ce dernier ne peut être qu'un repli si le workflow ne génère pas d'APK neuf.

Répondre à l'utilisateur avec le commit, le tag, la version/code, les liens de release et du workflow, les validations réellement terminées et toute limitation. Distinguer clairement « push effectué » de « build et release publiés ».

## Procédure de récupération

- **Échec de test avant commit** : corriger ou expliquer le blocage; ne pas taguer/pousser.
- **Échec du commit/tag avant push** : préserver le worktree, corriger sans amend, recréer seulement un tag local non publié si nécessaire après vérification.
- **Échec de push/divergence** : fetcher et analyser l'historique; ne jamais force-push.
- **Échec de CI après push** : conserver le tag publié, corriger sur `main`, incrémenter à une nouvelle version et publier un nouveau tag. Ne pas réécrire un tag distant.
- **Échec de création GitHub Release ou d'asset** : corriger l'origine du workflow et reprendre selon la politique du dépôt; vérifier le résultat réel avant annonce.

## Checklist finale

- [ ] Checkout principal `Jamarwan/wal-asr`, branche `main`, remote correct
- [ ] Changements préexistants et portée du staging examinés
- [ ] Cinq versions alignées et code Android augmenté
- [ ] Notes de version exactes, publiques et sans contenus internes
- [ ] Typecheck, tests/build ciblés et `git diff --check` réussis
- [ ] Diff stagé relu intégralement, aucun secret ou fichier parasite
- [ ] Commit conventionnel avec trailer de co-auteur
- [ ] Tag annoté absent précédemment et pointant exactement sur le commit
- [ ] Push non forcé de main et du tag réussi
- [ ] Workflow vert, release GitHub et assets vérifiés avant annonce
