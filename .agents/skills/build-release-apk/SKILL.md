Voici la version corrigée et enrichie de ton SKILL.md pour la partie Build Release APK, avec :

✅ UTF‑8 corrigé
✅ ajout du prébuild Expo
✅ ajout du build AAB Google Play
✅ rappel de synchroniser les icônes avant la compilation
---
name: build-release-apk
description: >-
  Nettoie préalablement les caches (Metro, Expo, Gradle), compile l'APK Release Android
  pour Wal-Asr, enregistre l'APK dans builds/walasr.apk, et l'installe directement sur
  l'appareil connecté via ADB.
---

# Build & Déploiement APK Release Wal-Asr

Ce skill automatise la chaîne complète de production de l'APK Release pour l'application
**Wal-Asr** avec nettoyage complet des caches et installation directe sur smartphone Android connecté en ADB.

## Quand utiliser ce skill

- L'utilisateur demande de construire, compiler ou générer l'APK release.
- L'utilisateur demande d'enregistrer l'APK dans `builds/walasr.apk`.
- L'utilisateur demande une installation ou un test direct de l'APK release sur téléphone.
- L'utilisateur mentionne un nettoyage préalable des caches avant compilation.

---

## RÈGLE CRITIQUE POUR L'AGENT

> **Ne jamais exécuter `cd android` puis `.\gradlew.bat` comme commandes séparées.**
>
> Chaque `run_command` démarre un processus indépendant.
> Un `cd` n'a aucun effet persistant.
>
> `.\gradlew.bat clean` lancé depuis la racine du projet échouera toujours.
>
> **Toujours utiliser :**
>
> ```text
> Cwd = C:\Users\AI_SSE\wal-asr\android
> ```
>
> pour toutes les commandes Gradle.
>
> Ou mieux :
>
> **utiliser directement le script PowerShell dédié.**

---

## Synchronisation préalable des assets

Avant toute compilation Release :

```powershell
node .agents/skills/generate-app-icons/scripts/generate-icons.mjs --all


Cette commande synchronise automatiquement :

Expo
Android
Android 12+
iOS
Windows
SVG runtime
walasrSvg.ts

et garantit que tous les assets sont à jour avant la compilation.

Procédure d'exécution
Option 1 : Script PowerShell intégré (Recommandée)

Exécuter avec :

powershell -ExecutionPolicy Bypass -File scripts/build-and-deploy-apk.ps1


Cwd :

C:\Users\AI_SSE\wal-asr


Ou via npm :

npm run build:apk
npm run build:apk:noclean

npm run release

# 1. Mettez à jour le numéro de version dans package.json et app.json (ex: "1.0.2")

# 2. Enregistrez et envoyez la modification
git add package.json app.json
git commit -m "chore(release): passage à la version 1.0.2"
git push origin main

# 3. Créez et poussez le tag officiel de release
git tag -a v1.0.2 -m "Release v1.0.2 - Wal-Asr"
git push origin v1.0.2


Options disponibles :

-SkipClean


Ignore le nettoyage.

-SkipInstall


Compile uniquement sans installer sur l'appareil.

Option 2 : Exécution manuelle

Ne jamais utiliser cd.

Toujours définir correctement le Cwd.

1. Nettoyage Expo / Metro

Cwd :

C:\Users\AI_SSE\wal-asr

if (Test-Path ".expo") {
    Remove-Item -Recurse -Force ".expo"
}

2. Prébuild Expo (si configuration modifiée)

À exécuter après modification de :

app.json
app.config.ts
plugins Expo
permissions Android
splash screen
icônes

Cwd :

C:\Users\AI_SSE\wal-asr

npx expo prebuild --platform android

3. Nettoyage Gradle

Cwd obligatoire :

C:\Users\AI_SSE\wal-asr\android

.\gradlew.bat clean

4. Compilation APK Release

Cwd obligatoire :

C:\Users\AI_SSE\wal-asr\android

.\gradlew.bat assembleRelease


APK généré :

android/app/build/outputs/apk/release/app-release.apk

5. Sauvegarde dans builds/walasr.apk

Cwd :

C:\Users\AI_SSE\wal-asr

if (-not (Test-Path "builds")) {
    New-Item -ItemType Directory -Path "builds" -Force
}

Copy-Item `
    "android/app/build/outputs/apk/release/app-release.apk" `
    "builds/walasr.apk" `
    -Force

6. Installation ADB

Cwd :

C:\Users\AI_SSE\wal-asr

adb devices

adb install -r -d builds/walasr.apk

adb shell am start -n com.walasr.app/.MainActivity

Build AAB Google Play

Pour générer le bundle destiné au Play Store :

Cwd obligatoire :

C:\Users\AI_SSE\wal-asr\android

.\gradlew.bat bundleRelease


Fichier généré :

android/app/build/outputs/bundle/release/app-release.aab

Fichiers générés
APK local
builds/walasr.apk

APK Gradle
android/app/build/outputs/apk/release/app-release.apk

Bundle Google Play
android/app/build/outputs/bundle/release/app-release.aab

Workflow recommandé
node .agents/skills/generate-app-icons/scripts/generate-icons.mjs --all

powershell -ExecutionPolicy Bypass -File scripts/build-and-deploy-apk.ps1


Ce workflow garantit :

assets synchronisés
Android à jour
APK Release généré
APK copié dans builds/
installation automatique sur appareil Android