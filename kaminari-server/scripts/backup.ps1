# Run from anywhere; resolves kaminari-server from this script's location.
$ErrorActionPreference = "Stop"

$serverDir = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $serverDir ".env"

if (!(Test-Path $envFile)) {
    Write-Error "Missing .env file at $envFile"
    exit 1
}

$dbUrl = $null
foreach ($line in Get-Content $envFile) {
    if ($line -match '^\s*DATABASE_URL=(.+)$') {
        $dbUrl = $Matches[1].Trim().Trim('"').Trim("'")
        break
    }
}

if (-not $dbUrl) {
    Write-Error "DATABASE_URL is not set in .env"
    exit 1
}

$backupDir = Join-Path $serverDir "backups"
if (!(Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$filename = Join-Path $backupDir "kaminari-$timestamp.dump"

& pg_dump -Fc "$dbUrl" -f "$filename"
if ($LASTEXITCODE -ne 0) {
    Write-Error "pg_dump failed"
    exit 1
}

Write-Host "Backup saved: $filename"

# Keep only the last 14 backups
Get-ChildItem -Path "$backupDir" -Filter "kaminari-*.dump" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -Skip 14 |
    Remove-Item -Force
