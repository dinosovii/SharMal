param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile
)

$ErrorActionPreference = "Stop"

$container = "sharmal-postgres"
$dbUser = "sharmal"
$restoreDb = "sharmal_restore_test"

if (!(Test-Path -LiteralPath $BackupFile -PathType Leaf)) {
    throw "Backup file not found."
}

$localFile = (Resolve-Path -LiteralPath $BackupFile).Path
$containerFile = "/tmp/restore-$([guid]::NewGuid()).dump"

Write-Host "Preparing database recovery..."

try {
    docker cp "$localFile" "${container}:${containerFile}"

    if ($LASTEXITCODE -ne 0) {
        throw "Could not copy backup into container."
    }

    docker exec $container pg_restore --list $containerFile | Out-Null

    if ($LASTEXITCODE -ne 0) {
        throw "Invalid backup archive."
    }

    # Only recreate the dedicated recovery test database.
    docker exec $container dropdb `
        -U $dbUser `
        --if-exists `
        $restoreDb

    if ($LASTEXITCODE -ne 0) {
        throw "Could not prepare test database."
    }

    docker exec $container createdb `
        -U $dbUser `
        $restoreDb

    if ($LASTEXITCODE -ne 0) {
        throw "Could not create test database."
    }

    docker exec $container pg_restore `
        -U $dbUser `
        -d $restoreDb `
        --no-owner `
        --no-privileges `
        --exit-on-error `
        --single-transaction `
        $containerFile

    if ($LASTEXITCODE -ne 0) {
        throw "Database restoration failed."
    }

    Write-Host "Restoration completed successfully." -ForegroundColor Green
    Write-Host "Restored database: $restoreDb"
    Write-Host "Original database remains untouched."
}
finally {
    docker exec $container rm -f $containerFile | Out-Null
}