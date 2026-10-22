# ==============================================================================
# Script de build APK Release avec nettoyage des caches et installation ADB
# Projet : Wal-Asr
# Destination : builds/walasr.apk
# ==============================================================================

param(
    [switch]$SkipInstall = $false,
    [switch]$SkipClean = $false
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot

if (-not (Test-Path "$projectRoot\package.json")) {
    $projectRoot = (Get-Location).Path
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  WAL-ASR : BUILD RELEASE APK + DEPLOIEMENT ADB" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Racine du projet : $projectRoot" -ForegroundColor Gray

# Verifications prealables
if (-not (Test-Path "$projectRoot\android\gradlew.bat")) {
    throw "gradlew.bat introuvable : $projectRoot\android\gradlew.bat"
}

# Supprime un dossier s'il existe (sans erreur bloquante)
function Remove-Dir($path) {
    if (Test-Path $path) {
        Write-Host "  - Suppression de $path" -ForegroundColor Gray
        Remove-Item -Recurse -Force $path -ErrorAction SilentlyContinue
    }
}

# 1. Nettoyage prealable des caches
if (-not $SkipClean) {

    Write-Host "`n[1/4] Nettoyage des caches (Expo, CMake, builds natifs)..." -ForegroundColor Yellow

    # Cache Expo
    Remove-Dir "$projectRoot\.expo"

    # Arreter les daemons Gradle pour liberer les fichiers verrouilles
    Push-Location "$projectRoot\android"
    try {
        .\gradlew.bat --stop | Out-Null
        Start-Sleep -Seconds 2
    }
    finally {
        Pop-Location
    }

    # Nettoyage manuel (remplace 'gradlew clean', qui echoue quand les
    # dossiers codegen des librairies natives n'existent pas)
    Remove-Dir "$projectRoot\android\.gradle"
    Remove-Dir "$projectRoot\android\build"
    Remove-Dir "$projectRoot\android\app\.cxx"
    Remove-Dir "$projectRoot\android\app\build"

    # Dossiers android/build des librairies natives (codegen regenere au build)
    $nodeModules = "$projectRoot\node_modules"
    if (Test-Path $nodeModules) {
        Get-ChildItem $nodeModules -Directory | ForEach-Object {
            if ($_.Name.StartsWith("@")) {
                Get-ChildItem $_.FullName -Directory | ForEach-Object {
                    Remove-Dir "$($_.FullName)\android\build"
                    Remove-Dir "$($_.FullName)\android\.cxx"
                }
            }
            else {
                Remove-Dir "$($_.FullName)\android\build"
                Remove-Dir "$($_.FullName)\android\.cxx"
            }
        }
    }

    Write-Host "  -> Caches nettoyes avec succes." -ForegroundColor Green
}
else {
    Write-Host "`n[1/4] Nettoyage des caches ignore (-SkipClean)." -ForegroundColor Yellow
}

# 2. Construction APK Release
Write-Host "`n[2/4] Compilation Gradle (assembleRelease)..." -ForegroundColor Yellow

Push-Location "$projectRoot\android"
try {
    .\gradlew.bat assembleRelease

    if ($LASTEXITCODE -ne 0) {
        throw "gradlew assembleRelease a echoue (code $LASTEXITCODE)."
    }
}
finally {
    Pop-Location
}

$releaseApkSource = "$projectRoot\android\app\build\outputs\apk\release\app-release.apk"

if (-not (Test-Path $releaseApkSource)) {
    throw "ERREUR : APK introuvable : $releaseApkSource"
}

# 3. Copie vers builds/walasr.apk
Write-Host "`n[3/4] Enregistrement dans builds/walasr.apk..." -ForegroundColor Yellow

$buildsDir = "$projectRoot\builds"

if (-not (Test-Path $buildsDir)) {
    New-Item -ItemType Directory -Path $buildsDir -Force | Out-Null
}

$targetApk = "$buildsDir\walasr.apk"

Copy-Item `
    -Path $releaseApkSource `
    -Destination $targetApk `
    -Force

$apkSizeMB = [math]::Round(((Get-Item $targetApk).Length / 1MB), 2)

Write-Host "  -> APK genere : $targetApk ($apkSizeMB Mo)" -ForegroundColor Green

# SHA256 (utile pour verification et archivage)
$apkHash = Get-FileHash $targetApk -Algorithm SHA256

Write-Host "  -> SHA256 : $($apkHash.Hash)" -ForegroundColor DarkGray

# 4. Installation ADB
if (-not $SkipInstall) {

    Write-Host "`n[4/4] Verification et installation via ADB..." -ForegroundColor Yellow

    if (-not (Get-Command adb -ErrorAction SilentlyContinue)) {
        throw "ADB introuvable dans le PATH."
    }

    $devicesOutput = adb devices

    Write-Host $devicesOutput -ForegroundColor Gray

    $hasDevice =
    ($devicesOutput -split "`r?`n" |
    Where-Object { $_ -match "\bdevice$" }).Count -gt 0

    if ($hasDevice) {

        Write-Host "  - Arret de l'ancienne instance de l'application..." -ForegroundColor Cyan
        adb shell am force-stop com.walasr.app

        Write-Host "  - Installation de walasr.apk..." -ForegroundColor Cyan

        $installOutput = adb install -r -d $targetApk 2>&1 | Out-String
        Write-Host $installOutput.Trim() -ForegroundColor Gray

        if ($installOutput -match "INSTALL_FAILED_UPDATE_INCOMPATIBLE") {
            Write-Host "  [!] Signature incompatible avec la version existante sur le telephone." -ForegroundColor Yellow
            Write-Host "      Desinstallation de l'ancienne version..." -ForegroundColor Yellow
            adb uninstall com.walasr.app | Out-Null
            $installOutput = adb install $targetApk 2>&1 | Out-String
            Write-Host $installOutput.Trim() -ForegroundColor Gray
        }

        if ($installOutput -match "Failure") {
            throw "Echec critique de l'installation ADB : $installOutput"
        }

        Write-Host "  - Lancement de l'application..." -ForegroundColor Cyan

        adb shell am start -n com.walasr.app/.MainActivity

        Start-Sleep -Seconds 2
        Write-Host "  - Rafraichissement des widgets..." -ForegroundColor Cyan
        adb shell am broadcast -a com.walasr.app.widget.ACTION_REFRESH | Out-Null
        adb shell am broadcast -a com.walasr.app.widget.ACTION_REFRESH_DASHBOARD | Out-Null
        adb shell am broadcast -a com.walasr.app.widget.ACTION_REFRESH_CELESTIAL | Out-Null

        Write-Host ""
        Write-Host "=== DEPLOIEMENT TERMINE AVEC SUCCES SUR LE TELEPHONE ===" -ForegroundColor Green
    }
    else {

        Write-Host ""
        Write-Host "  [!] Aucun appareil detecte via ADB." -ForegroundColor Yellow
        Write-Host "      APK disponible : $targetApk" -ForegroundColor Yellow
    }
}
else {
    Write-Host "`n[4/4] Installation ADB ignoree (-SkipInstall)." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  BUILD RELEASE TERMINE AVEC SUCCES" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan