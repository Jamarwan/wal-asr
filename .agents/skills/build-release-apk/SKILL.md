---
name: build-release-apk
description: >-
  Nettoie préalablement les caches (Metro, Expo, Gradle), compile l'APK Release Android
  pour Wal-Asr, enregistre l'APK dans builds/walasr.apk, et l'installe directement sur
  l'appareil connecté via ADB.
---

# Build & Déploiement APK Release Wal-Asr

Ce skill automatise la chaîne complète de production de l'APK Release pour l'application **Wal-Asr** avec nettoyage complet des caches et installation directe sur smartphone Android connecté en ADB.

## Quand utiliser ce skill
- L'utilisateur demande de construire, compiler ou générer l'APK release.
- L'utilisateur demande d'enregistrer l'APK dans `builds/walasr.apk`.
- L'utilisateur demande une installation ou un test direct de l'APK release sur téléphone.
- L'utilisateur mentionne un nettoyage préalable des caches avant compilation.

## Procédure d'exécution

### Option 1 : Exécution directe via le script PowerShell (Recommandée)
Exécuter la commande suivante depuis la racine du projet `c:\Users\AI_SSE\wal-asr` :
```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-and-deploy-apk.ps1
```
Ou via npm :
```bash
npm run build:apk
```

Options disponibles pour le script :
- `-SkipClean` : Ignore le nettoyage des caches si un rebuild incrémental rapide est souhaité.
- `-SkipInstall` : Compile et copie dans `builds/walasr.apk` sans installer sur le téléphone.

---

### Option 2 : Procédure manuelle étape par étape

#### 1. Nettoyage préalable des caches
```powershell
# Suppression du cache bundler Expo/Metro
if (Test-Path ".expo") { Remove-Item -Recurse -Force ".expo" }

# Nettoyage Gradle
cd android
.\gradlew.bat clean
cd ..
```

#### 2. Compilation de l'APK Release
```powershell
cd android
.\gradlew.bat assembleRelease
cd ..
```
L'APK brut produit se trouve dans :
`android/app/build/outputs/apk/release/app-release.apk`

#### 3. Sauvegarde dans builds/walasr.apk
```powershell
if (-not (Test-Path "builds")) { New-Item -ItemType Directory -Path "builds" -Force }
Copy-Item "android/app/build/outputs/apk/release/app-release.apk" "builds/walasr.apk" -Force
```

#### 4. Déploiement ADB sur l'appareil connecté
```powershell
# Vérification de l'appareil
adb devices

# Installation de l'APK (remplace l'installation existante sans perdre les données)
adb install -r -d builds/walasr.apk

# Lancement automatique de l'application
adb shell am start -n com.walasr.app/.MainActivity
```
