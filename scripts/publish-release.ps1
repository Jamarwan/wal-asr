param(
    [string]$Tag = ""
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location $projectRoot
try {
    if (-not (Test-Path ".git")) {
        throw "Le script doit être exécuté dans un checkout Git."
    }

    $package = Get-Content ".\package.json" -Raw | ConvertFrom-Json
    if ([string]::IsNullOrWhiteSpace($Tag)) {
        $Tag = "v$($package.version)"
    }
    if ($Tag -notmatch '^v\d+\.\d+\.\d+$') {
        throw "Tag invalide '$Tag'. Format attendu : vX.Y.Z."
    }
    if ($Tag -ne "v$($package.version)") {
        throw "Le tag $Tag ne correspond pas à package.json (v$($package.version))."
    }

    $branch = git branch --show-current
    if ($LASTEXITCODE -ne 0) {
        throw "Impossible de déterminer la branche courante."
    }
    if ($branch -ne "main") {
        throw "Publication refusée : branche courante '$branch', branche attendue 'main'."
    }

    $status = git status --porcelain
    if ($LASTEXITCODE -ne 0) {
        throw "Impossible de vérifier l'état Git."
    }
    if ($status) {
        throw "Publication refusée : le worktree ou l'index contient des changements non commités.`n$status"
    }

    git fetch origin main --tags
    if ($LASTEXITCODE -ne 0) {
        throw "Échec de récupération de origin/main et des tags."
    }

    $localTagType = git cat-file -t $Tag 2>$null
    if ($LASTEXITCODE -ne 0 -or $localTagType -ne "tag") {
        throw "Le tag annoté local $Tag doit être créé avant la publication."
    }
    $tagCommit = git rev-list -n 1 $Tag
    $headCommit = git rev-parse HEAD
    if ($LASTEXITCODE -ne 0 -or $tagCommit -ne $headCommit) {
        throw "Le tag $Tag doit pointer exactement sur HEAD."
    }

    git merge-base --is-ancestor origin/main HEAD
    if ($LASTEXITCODE -ne 0) {
        throw "Publication refusée : HEAD diverge de origin/main ou n'en descend pas."
    }

    git ls-remote --exit-code origin "refs/tags/$Tag" *> $null
    if ($LASTEXITCODE -eq 0) {
        throw "Le tag $Tag existe déjà sur origin; les tags publiés ne sont jamais remplacés."
    }
    if ($LASTEXITCODE -ne 2) {
        throw "Impossible de vérifier si le tag $Tag existe sur origin."
    }

    git push origin "HEAD:refs/heads/main" "refs/tags/$Tag"
    if ($LASTEXITCODE -ne 0) {
        throw "Échec de publication. Vérifiez l'état distant avant toute nouvelle tentative."
    }

    Write-Host "Tag $Tag et branche main publiés." -ForegroundColor Green
    Write-Host "Workflow de release : https://github.com/Jamarwan/wal-asr/actions"
}
finally {
    Pop-Location
}
