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
    $projectRoot = Get-Location
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  WAL-ASR : BUILD RELEASE APK + DEPLOIEMENT ADB" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Racine du projet : $projectRoot" -ForegroundColor Gray

# Vérifications préalables
if (-not (Test-Path "$projectRoot\android\gradlew.bat")) {
    throw "gradlew.bat introuvable : $projectRoot\android\gradlew.bat"
}

# 1. Nettoyage préalable des caches
if (-not $SkipClean) {

    Write-Host "`n[1/4] Nettoyage des caches (Metro, Expo, Gradle)..." -ForegroundColor Yellow

    # Cache Expo
    if (Test-Path "$projectRoot\.expo") {
        Write-Host "  - Suppression du cache .expo..." -ForegroundColor Gray
        Remove-Item -Recurse -Force "$projectRoot\.expo" -ErrorAction SilentlyContinue
    }

    # Nettoyage Gradle
    Write-Host "  - Nettoyage Gradle (gradlew clean)..." -ForegroundColor Gray

    Push-Location "$projectRoot\android"

    try {
        .\gradlew.bat clean

        if ($LASTEXITCODE -ne 0) {
            throw "gradlew clean a échoué."
        }
    }
    finally {
        Pop-Location
    }

    Write-Host "  -> Caches nettoyés avec succès." -ForegroundColor Green
}
else {
    Write-Host "`n[1/4] Nettoyage des caches ignoré (-SkipClean)." -ForegroundColor Yellow
}

# 2. Construction APK Release
Write-Host "`n[2/4] Compilation Gradle (assembleRelease)..." -ForegroundColor Yellow

Push-Location "$projectRoot\android"
try {
    .\gradlew.bat assembleRelease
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

Write-Host "  -> APK généré : $targetApk ($apkSizeMB Mo)" -ForegroundColor Green

# SHA256 (utile pour vérification et archivage)
$apkHash = Get-FileHash $targetApk -Algorithm SHA256

Write-Host "  -> SHA256 : $($apkHash.Hash)" -ForegroundColor DarkGray

# 4. Installation ADB
if (-not $SkipInstall) {

    Write-Host "`n[4/4] Vérification et installation via ADB..." -ForegroundColor Yellow

    if (-not (Get-Command adb -ErrorAction SilentlyContinue)) {
        throw "ADB introuvable dans le PATH."
    }

    $devicesOutput = adb devices

    Write-Host $devicesOutput -ForegroundColor Gray

    $hasDevice =
    ($devicesOutput -split "`r?`n" |
    Where-Object { $_ -match "\bdevice$" }).Count -gt 0

    if ($hasDevice) {

        Write-Host "  - Installation de walasr.apk..." -ForegroundColor Cyan

        adb install -r -d $targetApk

        Write-Host "  - Lancement de l'application..." -ForegroundColor Cyan

        adb shell am start -n com.walasr.app/.MainActivity

        Write-Host ""
        Write-Host "=== DEPLOIEMENT TERMINE AVEC SUCCES SUR LE TELEPHONE ===" -ForegroundColor Green
    }
    else {

        Write-Host ""
        Write-Host "  [!] Aucun appareil détecté via ADB." -ForegroundColor Yellow
        Write-Host "      APK disponible : $targetApk" -ForegroundColor Yellow
    }
}
else {
    Write-Host "`n[4/4] Installation ADB ignorée (-SkipInstall)." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  BUILD RELEASE TERMINE AVEC SUCCES" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan