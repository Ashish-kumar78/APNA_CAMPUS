# APNA CAMPUS — Encrypted Backup Integrity Verification Utility (Phase 0.5)
# Verifies SHA-256 checksum, decrypts to a temporary file, and validates archive TOC with pg_restore --list.

param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,
  [string]$PassphraseEnv = 'BACKUP_ENCRYPTION_KEY'
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path $BackupFile)) { throw "Backup file not found: $BackupFile" }
$resolvedEnc = [System.IO.Path]::GetFullPath($BackupFile)
$shaFile = "${resolvedEnc}.sha256"

$pgRestore = (Get-Command 'pg_restore.exe' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
if (-not $pgRestore) {
  $pgRestore = (Get-ChildItem "C:\Program Files\PostgreSQL" -Recurse -Depth 3 -Filter 'pg_restore.exe' -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1).FullName
}
if (-not $pgRestore) { throw "Required tool 'pg_restore.exe' not found." }

$openssl = (Get-Command 'openssl.exe' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
if (-not $openssl) { throw "Required tool 'openssl.exe' not found." }

# 1. Verify SHA-256 checksum
if (-not (Test-Path $shaFile)) { throw "Missing checksum file: $shaFile" }
$expectedHash = ((Get-Content $shaFile -Raw).Trim() -split '\s+')[0].ToLower()
$actualHash = (Get-FileHash -Path $resolvedEnc -Algorithm SHA256).Hash.ToLower()
if ($expectedHash -ne $actualHash) {
  throw "CHECKSUM MISMATCH! Expected $expectedHash, got $actualHash"
}
Write-Host "[verify-backup] SHA-256 checksum PASSED ($actualHash)"

# 2. Decrypt to temporary file & validate archive with pg_restore --list
$passphrase = [System.Environment]::GetEnvironmentVariable($PassphraseEnv)
if ([string]::IsNullOrWhiteSpace($passphrase)) {
  throw "Set env:$PassphraseEnv before verifying an encrypted backup."
}

$tmpPlain = Join-Path ([System.IO.Path]::GetTempPath()) "apna_verify_$([Guid]::NewGuid().ToString('N')).dump"
try {
  $env:APNA_BKP_PASS = $passphrase
  try {
    & $openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in $resolvedEnc -out $tmpPlain -pass env:APNA_BKP_PASS
    if ($LASTEXITCODE -ne 0) { throw "OpenSSL decryption failed (wrong key or corrupt archive)." }
  } finally {
    Remove-Item Env:APNA_BKP_PASS -ErrorAction SilentlyContinue
  }

  $toc = & $pgRestore --list $tmpPlain
  if ($LASTEXITCODE -ne 0) { throw "pg_restore --list failed (archive integrity error)." }

  $tableEntries = ($toc | Select-String ' TABLE public ').Count
  $enumEntries  = ($toc | Select-String ' TYPE public ').Count
  $fkEntries    = ($toc | Select-String ' FK CONSTRAINT public ').Count
  Write-Host "[verify-backup] ARCHIVE INTEGRITY PASSED: TOC_lines=$($toc.Count), tables=$tableEntries, types=$enumEntries, fk_constraints=$fkEntries"
} finally {
  if (Test-Path $tmpPlain) {
    Remove-Item -Path $tmpPlain -Force -ErrorAction SilentlyContinue
  }
}

