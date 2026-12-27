# APNA CAMPUS — Encrypted PostgreSQL Backup Utility (Phase 0.5)
# Uses pg_dump custom format (-Fc) + SHA-256 checksum + OpenSSL AES-256-CBC (PBKDF2).
# NEVER prints credentials or connection strings. Never commits backups to Git.

param(
  [string]$SourceUrlEnv = 'DIRECT_URL',
  [string]$SourceUrl = '',
  [string]$BackupDir = "$PSScriptRoot\..\backups",
  [string]$Prefix = 'apna_campus',
  [string]$PassphraseEnv = 'BACKUP_ENCRYPTION_KEY',
  [int]$RetentionDays = 30
)

$ErrorActionPreference = 'Stop'

function Write-Log([string]$msg) {
  $line = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $msg"
  Write-Host $line
  if ($script:logFile) { Add-Content -Path $script:logFile -Value $line }
}

function Find-Tool([string]$name, [string]$pgPattern) {
  $cmd = Get-Command $name -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $found = Get-ChildItem "C:\Program Files\PostgreSQL" -Recurse -Depth 3 -Filter $pgPattern -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1
  if ($found) { return $found.FullName }
  throw "Required tool '$name' not found. Install PostgreSQL client tools and OpenSSL."
}

$resolvedDir = [System.IO.Path]::GetFullPath($BackupDir)
New-Item -ItemType Directory -Force -Path $resolvedDir | Out-Null
$script:logFile = Join-Path $resolvedDir 'backup.log'

$pgDump = Find-Tool 'pg_dump.exe' 'pg_dump.exe'
$openssl = (Get-Command 'openssl.exe' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
if (-not $openssl) { throw "Required tool 'openssl.exe' not found on PATH." }

# Resolve connection string securely without printing it
$connUrl = $SourceUrl
if ([string]::IsNullOrWhiteSpace($connUrl)) {
  $connUrl = [System.Environment]::GetEnvironmentVariable($SourceUrlEnv)
}
if ([string]::IsNullOrWhiteSpace($connUrl)) {
  $envPath = Join-Path $PSScriptRoot '..\backend\.env'
  if (Test-Path $envPath) {
    $line = Get-Content $envPath | Where-Object { $_ -match "^\s*$SourceUrlEnv=" } | Select-Object -First 1
    if ($line) {
      $connUrl = ($line -replace "^\s*$SourceUrlEnv=", '').Trim().Trim('"').Trim("'")
    }
  }
}
if ([string]::IsNullOrWhiteSpace($connUrl)) {
  throw "Connection URL not found in -$SourceUrl, env:$SourceUrlEnv, or backend/.env."
}

$passphrase = [System.Environment]::GetEnvironmentVariable($PassphraseEnv)
if ([string]::IsNullOrWhiteSpace($passphrase) -or $passphrase.Length -lt 12) {
  throw "Set env:$PassphraseEnv (minimum 12 characters) before creating an encrypted backup."
}

$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$plainDump = Join-Path $resolvedDir "${Prefix}_${timestamp}.dump"
$encFile   = "${plainDump}.enc"
$shaFile   = "${encFile}.sha256"

try {
  Write-Log "Starting custom-format pg_dump backup (target env: $SourceUrlEnv)..."
  & $pgDump "--dbname=$connUrl" --format=custom --no-owner --no-privileges --file=$plainDump
  if ($LASTEXITCODE -ne 0) { throw "pg_dump exited with code $LASTEXITCODE" }

  Write-Log "Encrypting backup with OpenSSL AES-256-CBC + PBKDF2 (200,000 iterations)..."
  $env:APNA_BKP_PASS = $passphrase
  try {
    & $openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -in $plainDump -out $encFile -pass env:APNA_BKP_PASS
    if ($LASTEXITCODE -ne 0) { throw "openssl encryption exited with code $LASTEXITCODE" }
  } finally {
    Remove-Item Env:APNA_BKP_PASS -ErrorAction SilentlyContinue
  }

  $hash = (Get-FileHash -Path $encFile -Algorithm SHA256).Hash.ToLower()
  "$hash  $(Split-Path $encFile -Leaf)" | Set-Content -Path $shaFile -NoNewline

  # Delete unencrypted dump immediately after encryption succeeds
  Remove-Item -Path $plainDump -Force -ErrorAction SilentlyContinue

  $sizeBytes = (Get-Item $encFile).Length
  Write-Log "SUCCESS: Encrypted backup created: $(Split-Path $encFile -Leaf) ($sizeBytes bytes, sha256=$hash)"

  # Retention cleanup (removes only matching expired encrypted backups & checksums)
  if ($RetentionDays -gt 0) {
    $cutoff = (Get-Date).AddDays(-$RetentionDays)
    Get-ChildItem -Path $resolvedDir -Filter "${Prefix}_*.dump.enc" | Where-Object { $_.LastWriteTime -lt $cutoff } | ForEach-Object {
      Remove-Item -Path $_.FullName -Force -ErrorAction SilentlyContinue
      Remove-Item -Path "$($_.FullName).sha256" -Force -ErrorAction SilentlyContinue
      Write-Log "RETENTION: Removed expired backup $($_.Name)"
    }
  }

  Write-Output $encFile
} finally {
  if (Test-Path $plainDump) {
    Remove-Item -Path $plainDump -Force -ErrorAction SilentlyContinue
  }
}

