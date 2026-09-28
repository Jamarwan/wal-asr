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

---

## REGLE CRITIQUE POUR L'AGENT

> **Ne jamais executer `cd android` puis `.\gradlew.bat` comme commandes separees.**
> Chaque `run_command` demarre un processus independant : `cd` n'a **aucun effet persistant**.
> `.\gradlew.bat clean` lance depuis la racine du projet echouera toujours ("terme non reconnu").
>
> **Solution : utiliser toujours le parametre `Cwd = c:\Users\AI_SSE\wal-asr\android` dans `run_command`.**
> **Ou mieux : utiliser le script PS1 qui gere tout correctement.**

---

## Procedure d'execution

### Option 1 : Script PowerShell integre (Recommandee)

Executer avec `run_command`, `Cwd = c:\Users\AI_SSE\wal-asr` :

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-and-deploy-apk.ps1
```

Ou via npm (meme `Cwd`) :
```bash
npm run build:apk
```

Options disponibles pour le script :
- `-SkipClean` : Ignore le nettoyage des caches.
- `-SkipInstall` : Compile uniquement, sans installer sur le telephone.

---

### Option 2 : Commandes manuelles etape par etape

> Chaque etape doit utiliser le bon `Cwd` - **ne jamais utiliser `cd`**.

#### 1. Nettoyage cache Expo/Metro

```powershell
# Cwd = c:\Users\AI_SSE\wal-asr
if (Test-Path ".expo") { Remove-Item -Recurse -Force ".expo" }
```

#### 2. Nettoyage Gradle

```powershell
# Cwd = c:\Users\AI_SSE\wal-asr\android  <- OBLIGATOIRE
.\gradlew.bat clean
```

#### 3. Compilation APK Release

```powershell
# Cwd = c:\Users\AI_SSE\wal-asr\android  <- OBLIGATOIRE
.\gradlew.bat assembleRelease
```

APK produit : `android/app/build/outputs/apk/release/app-release.apk`

#### 4. Sauvegarde dans builds/walasr.apk

```powershell
# Cwd = c:\Users\AI_SSE\wal-asr
if (-not (Test-Path "builds")) { New-Item -ItemType Directory -Path "builds" -Force }
Copy-Item "android/app/build/outputs/apk/release/app-release.apk" "builds/walasr.apk" -Force
```

#### 5. Deploiement ADB

```powershell
# Cwd = c:\Users\AI_SSE\wal-asr
adb devices
adb install -r -d builds/walasr.apk
adb shell am start -n com.walasr.app/.MainActivity
```
