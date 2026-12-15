$ErrorActionPreference = "Stop"

$container = "sharmal-postgres"
$database = "sharmal_db"
$dbUser = "sharmal"

$backendDir = Split-Path -Parent $PSScriptRoot
$backupDir = Join-Path $backendDir "backups"

New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$fileName = "sharmal-$timestamp.dump"

$containerFile = "/tmp/$fileName"
$localFile = Join-Path $backupDir $fileName

Write-Host "Creating SharMal database backup..."

try {
    docker exec $container pg_dump `
        -U $dbUser `
        -d $database `
        -Fc `
        -f $containerFile

    if ($LASTEXITCODE -ne 0) {
        throw "Database backup failed."
    }

    docker exec $container pg_restore --list $containerFile | Out-Null

    if ($LASTEXITCODE -ne 0) {
        throw "Backup archive validation failed."
    }

    docker cp "${container}:${containerFile}" "$localFile"

    if ($LASTEXITCODE -ne 0) {
        throw "Could not copy backup to local storage."
    }

    if (!(Test-Path $localFile) -or
        (Get-Item $localFile).Length -eq 0) {
        throw "Backup file is missing or empty."
    }

    Write-Host "Backup completed successfully." -ForegroundColor Green
    Write-Host "Saved to: $localFile"
}
finally {
    docker exec $container rm -f $containerFile | Out-Null
}