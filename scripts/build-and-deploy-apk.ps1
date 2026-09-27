# ==============================================================================
# Script de build APK Release avec nettoyage des caches et installation ADB
# Projet : Wal-asr
# Destination : builds/walasr.apk
# ==============================================================================

param(
    [switch]$SkipInstall = $false,
    [switch]$SkipClean = $false
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path "$projectRoot\package.json")) {
    $projectRoot = Get-Location
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  WAL-ASR : BUILD RELEASE APK + DEPLOIEMENT ADB" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Racine du projet : $projectRoot" -ForegroundColor Gray

# 1. Nettoyage prealable des caches
if (-not $SkipClean) {
    Write-Host "`n[1/4] Nettoyage des caches (Metro, Expo, Gradle)..." -ForegroundColor Yellow
    
    # Nettoyage cache .expo
    if (Test-Path "$projectRoot\.expo") {
        Write-Host "  - Suppression du cache .expo..." -ForegroundColor Gray
        Remove-Item -Recurse -Force "$projectRoot\.expo" -ErrorAction SilentlyContinue
    }

    # Nettoyage Gradle
    Write-Host "  - Nettoyage Gradle (gradlew clean)..." -ForegroundColor Gray
    Push-Location "$projectRoot\android"
    try {
        .\gradlew.bat clean
    } finally {
        Pop-Location
    }
    Write-Host "  -> Caches nettoyes avec succes." -ForegroundColor Green
} else {
    Write-Host "`n[1/4] Nettoyage des caches ignore (-SkipClean)." -ForegroundColor Yellow
}

# 2. Construction de l'APK Release
Write-Host "`n[2/4] Compilation Gradle (assembleRelease)..." -ForegroundColor Yellow
Push-Location "$projectRoot\android"
try {
    .\gradlew.bat assembleRelease
} finally {
    Pop-Location
}

$releaseApkSource = "$projectRoot\android\app\build\outputs\apk\release\app-release.apk"
if (-not (Test-Path $releaseApkSource)) {
    Write-Error "ERREUR : L'APK de release n'a pas ete trouve a l'emplacement : $releaseApkSource"
    exit 1
}

# 3. Enregistrement dans builds/walasr.apk
Write-Host "`n[3/4] Enregistrement dans builds/walasr.apk..." -ForegroundColor Yellow
$buildsDir = "$projectRoot\builds"
if (-not (Test-Path $buildsDir)) {
    New-Item -ItemType Directory -Path $buildsDir -Force | Out-Null
}

$targetApk = "$buildsDir\walasr.apk"
Copy-Item -Path $releaseApkSource -Destination $targetApk -Force

$apkSizeMB = [math]::Round(((Get-Item $targetApk).Length / 1MB), 2)
Write-Host "  -> APK genere avec succes : $targetApk ($apkSizeMB Mo)" -ForegroundColor Green

# 4. Installation ADB sur appareil connecte
if (-not $SkipInstall) {
    Write-Host "`n[4/4] Verification et installation via ADB..." -ForegroundColor Yellow
    $devicesOutput = adb devices
    Write-Host $devicesOutput -ForegroundColor Gray

    $hasDevice = ($devicesOutput -split "`r?`n" | Where-Object { $_ -match "\bdevice$" }).Count -gt 0
    if ($hasDevice) {
        Write-Host "  - Installation de walasr.apk sur l'appareil..." -ForegroundColor Cyan
        adb install -r -d $targetApk

        Write-Host "  - Lancement de l'application (com.walasr.app)..." -ForegroundColor Cyan
        adb shell am start -n com.walasr.app/.MainActivity

        Write-Host "`n=== DEPLOIEMENT TERMINE AVEC SUCCES SUR LE TELEPHONE ===" -ForegroundColor Green
    } else {
        Write-Host "  [!] Aucun appareil detecte via ADB. L'APK est disponible dans builds/walasr.apk." -ForegroundColor Yellow
    }
} else {
    Write-Host "`n[4/4] Installation ADB ignoree (-SkipInstall)." -ForegroundColor Yellow
}
