# APNA CAMPUS — Isolated Test PostgreSQL Cleanup Script (Phase 0.4A.1)
# Stops and removes ONLY the isolated disposable test DB (Docker volume or .pgtest-data).
# NEVER touches live Neon or any system PostgreSQL service.

param(
  [ValidateSet('auto', 'docker', 'local')]
  [string]$Mode = 'auto',
  [switch]$RemoveData,
  [string]$LocalDataDir = "$PSScriptRoot\..\.pgtest-data"
)

$ErrorActionPreference = 'Stop'

if ($Mode -eq 'auto' -or $Mode -eq 'docker') {
  try {
    docker info --format '{{.ServerVersion}}' 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) {
      $argsList = @('compose', '-f', "$PSScriptRoot\..\docker-compose.test.yml", 'down')
      if ($RemoveData) { $argsList += '-v' }
      & docker @argsList
      Write-Host "[cleanup-test-db] Docker test environment cleaned up."
      if ($Mode -eq 'docker') { exit 0 }
    }
  } catch {
    if ($Mode -eq 'docker') { throw }
  }
}

$resolvedData = [System.IO.Path]::GetFullPath($LocalDataDir)
if ($resolvedData -notmatch 'pgtest|test-db') {
  throw "SAFETY BLOCK: Refusing to touch directory without 'pgtest' or 'test-db': $resolvedData"
}

$pgBin = Get-ChildItem "C:\Program Files\PostgreSQL" -Recurse -Depth 3 -Filter "pg_ctl.exe" -ErrorAction SilentlyContinue |
  Sort-Object FullName -Descending |
  Select-Object -First 1 |
  ForEach-Object { $_.DirectoryName }

if ($pgBin -and (Test-Path (Join-Path $resolvedData "postmaster.pid"))) {
  & "$pgBin\pg_ctl.exe" -D $resolvedData stop -m fast
  Write-Host "[cleanup-test-db] Stopped local isolated PostgreSQL instance."
}

if ($RemoveData -and (Test-Path $resolvedData)) {
  Remove-Item -Path $resolvedData -Recurse -Force
  Write-Host "[cleanup-test-db] Removed disposable data directory: $resolvedData"
}

