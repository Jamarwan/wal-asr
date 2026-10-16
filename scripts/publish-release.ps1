# ==============================================================================
# Script d'automatisation de publication de Release (Git Tag + Push GitHub)
# Projet : Wal-Asr
# ==============================================================================

param(
    [string]$Tag = ""
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path "$projectRoot\package.json")) {
    $projectRoot = (Get-Location).Path
}

# 1. Recuperer la version depuis package.json si non fournie
if ([string]::IsNullOrWhiteSpace($Tag)) {
    $packageJson = Get-Content "$projectRoot\package.json" -Raw | ConvertFrom-Json
    $Tag = "v$($packageJson.version)"
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  WAL-ASR : PUBLICATION DE RELEASE ($Tag)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 2. Verifier l'etat du depot git
Push-Location $projectRoot
try {
    $status = git status --porcelain
    if ($status) {
        Write-Host "  [!] Modifications locales non commitees detectees :" -ForegroundColor Yellow
        Write-Host $status -ForegroundColor DarkGray
        $confirm = Read-Host "Souhaitez-vous commiter ces changements avant de taguer ? (O/N)"
        if ($confirm -eq "O" -or $confirm -eq "o") {
            git add .
            git commit -m "chore(release): prepare release $Tag"
            git push origin main
        }
    }

    # 3. Verifier si le tag existe deja
    $existingTag = git tag -l $Tag
    if ($existingTag) {
        Write-Host "  [!] Le tag $Tag existe deja localement." -ForegroundColor Yellow
        $override = Read-Host "Voulez-vous supprimer et recreer le tag $Tag ? (O/N)"
        if ($override -eq "O" -or $override -eq "o") {
            git tag -d $Tag
            git push origin --delete $Tag -ErrorAction SilentlyContinue
        } else {
            Write-Host "Operation annulee." -ForegroundColor Red
            exit 1
        }
    }

    # 4. Creer le tag annote
    Write-Host "`n[1/2] Creation du tag Git '$Tag'..." -ForegroundColor Yellow
    git tag -a $Tag -m "Release $Tag - Wal-Asr"
    Write-Host "  -> Tag $Tag cree avec succes." -ForegroundColor Green

    # 5. Pousser le tag vers GitHub
    Write-Host "`n[2/2] Envoi du tag vers GitHub (origin $Tag)..." -ForegroundColor Yellow
    git push origin $Tag
    Write-Host "  -> Tag $Tag pousse sur GitHub avec succes !" -ForegroundColor Green

    Write-Host ""
    Write-Host "==========================================================" -ForegroundColor Cyan
    Write-Host "  PIPELINE CI/CD DECLENCHE AVEC SUCCES !" -ForegroundColor Green
    Write-Host "==========================================================" -ForegroundColor Cyan
    Write-Host "GitHub Actions va automatiquement :" -ForegroundColor Gray
    Write-Host "  1. Compiler l'APK Release optimise (walasr.apk)" -ForegroundColor Gray
    Write-Host "  2. Calculer l'empreinte SHA256" -ForegroundColor Gray
    Write-Host "  3. Publier la Release $Tag avec walasr.apk en piece jointe" -ForegroundColor Gray
    Write-Host "  4. Mettre a jour Obtainium automatiquement pour tous les utilisateurs" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Suivi du build en direct : https://github.com/Jamarwan/wal-asr/actions" -ForegroundColor Cyan
    Write-Host "==========================================================" -ForegroundColor Cyan
}
finally {
    Pop-Location
}
