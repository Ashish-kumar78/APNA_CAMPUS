# APNA CAMPUS — Safe Encrypted PostgreSQL Restore Utility (Phase 0.5)
# STRICT SAFEGUARDS:
#   - Refuses to restore over live Neon, Render, Supabase, AWS, or protected database names
#     (apna_campus_dev, neondb) unless overridden by explicit offline DR procedure.
#   - Verifies SHA-256 checksum & decrypts only to a temporary file deleted immediately after.

param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,
  [Parameter(Mandatory = $true)]
  [string]$TargetUrl,
  [string]$PassphraseEnv = 'BACKUP_ENCRYPTION_KEY',
  [switch]$ConfirmDisposableLocalTarget
)

$ErrorActionPreference = 'Stop'

# --- STRICT SAFETY BLOCKS ---
$blockedHosts = @('neon.tech', 'render.com', 'supabase.co', 'amazonaws.com', 'azure.com', 'googleapis.com')
foreach ($h in $blockedHosts) {
  if ($TargetUrl -match [regex]::Escape($h)) {
    throw "SAFETY BLOCK: Refusing to restore over remote/cloud host '$h'. Restore into an isolated local PostgreSQL database first."
  }
}
if ($TargetUrl -notmatch '127\.0\.0\.1|localhost') {
  throw "SAFETY BLOCK: TargetUrl must target localhost/127.0.0.1 only."
}
if ($TargetUrl -match '/(apna_campus_dev|neondb)(\?|$)') {
  throw "SAFETY BLOCK: Refusing to overwrite protected database name (apna_campus_dev or neondb)."
}
if (-not $ConfirmDisposableLocalTarget) {
  throw "SAFETY BLOCK: Pass -ConfirmDisposableLocalTarget to confirm TargetUrl is a disposable local database."
}

$resolvedEnc = [System.IO.Path]::GetFullPath($BackupFile)
if (-not (Test-Path $resolvedEnc)) { throw "Backup file not found: $resolvedEnc" }

# 1. Verify checksum & archive integrity first
& "$PSScriptRoot\verify-backup.ps1" -BackupFile $resolvedEnc -PassphraseEnv $PassphraseEnv

$pgRestore = (Get-Command 'pg_restore.exe' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
if (-not $pgRestore) {
  $pgRestore = (Get-ChildItem "C:\Program Files\PostgreSQL" -Recurse -Depth 3 -Filter 'pg_restore.exe' -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1).FullName
}
$openssl = (Get-Command 'openssl.exe' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
$passphrase = [System.Environment]::GetEnvironmentVariable($PassphraseEnv)

$tmpPlain = Join-Path ([System.IO.Path]::GetTempPath()) "apna_restore_$([Guid]::NewGuid().ToString('N')).dump"
try {
  $env:APNA_BKP_PASS = $passphrase
  try {
    & $openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in $resolvedEnc -out $tmpPlain -pass env:APNA_BKP_PASS
    if ($LASTEXITCODE -ne 0) { throw "OpenSSL decryption failed." }
  } finally {
    Remove-Item Env:APNA_BKP_PASS -ErrorAction SilentlyContinue
  }

  Write-Host "[database-restore] Restoring backup into isolated local target..."
  $psql = (Get-Command 'psql.exe' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
  if (-not $psql) {
    $psql = (Get-ChildItem "C:\Program Files\PostgreSQL" -Recurse -Depth 3 -Filter 'psql.exe' -ErrorAction SilentlyContinue |
      Sort-Object FullName -Descending | Select-Object -First 1).FullName
  }
  $tmpSql = "${tmpPlain}.sql"
  try {
    & $pgRestore --no-owner --no-privileges --file=$tmpSql $tmpPlain
    if ($LASTEXITCODE -ne 0) { throw "pg_restore SQL extraction exited with code $LASTEXITCODE" }
    # Filter Neon-proprietary column attribute metadata (pg_attver) not recognized by vanilla PostgreSQL
    $filtered = Get-Content $tmpSql | Where-Object { $_ -notmatch 'SET \(pg_attver=' }
    $removedLines = (Get-Content $tmpSql).Count - $filtered.Count
    if ($removedLines -gt 0) {
      Write-Host "[database-restore] Filtered $removedLines Neon-specific pg_attver metadata line(s) for vanilla PostgreSQL compatibility."
    }
    $filtered | Set-Content -Path $tmpSql -Encoding UTF8
    & $psql "--dbname=$TargetUrl" -v ON_ERROR_STOP=1 -f $tmpSql
    if ($LASTEXITCODE -ne 0) { throw "psql restore exited with code $LASTEXITCODE" }
  } finally {
    if (Test-Path $tmpSql) { Remove-Item -Path $tmpSql -Force -ErrorAction SilentlyContinue }
  }
  Write-Host "[database-restore] SUCCESS: Backup restored cleanly into isolated local database."
} finally {
  if (Test-Path $tmpPlain) {
    Remove-Item -Path $tmpPlain -Force -ErrorAction SilentlyContinue
  }
}

