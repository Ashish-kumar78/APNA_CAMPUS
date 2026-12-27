# APNA CAMPUS — Isolated Test PostgreSQL Setup Script (Phase 0.4A.1)
# Prefers Docker Desktop (docker-compose.test.yml) and supports local PostgreSQL 18.
# STRICT SAFEGUARD: refuses any non-localhost or Neon/production connection string.

param(
  [ValidateSet('auto', 'docker', 'local')]
  [string]$Mode = 'auto',
  [int]$Port = 5439,
  [string]$Database = 'apna_campus_test',
  [string]$User = 'apna_test',
  [string]$Password = 'apna_test_local_only',
  [string]$LocalDataDir = "$PSScriptRoot\..\.pgtest-data"
)

$ErrorActionPreference = 'Stop'

function Assert-SafeTestUrl {
  param([string]$Url)
  if ([string]::IsNullOrWhiteSpace($Url)) { return }
  $blocked = @('neon.tech', 'render.com', 'supabase.co', 'amazonaws.com', 'azure.com', 'googleapis.com')
  foreach ($domain in $blocked) {
    if ($Url -match [regex]::Escape($domain)) {
      throw "SAFETY BLOCK: TEST_DATABASE_URL references remote/cloud host '$domain'. Refusing to proceed."
    }
  }
  if ($Url -notmatch '127\.0\.0\.1|localhost') {
    throw "SAFETY BLOCK: TEST_DATABASE_URL must target localhost/127.0.0.1 only."
  }
  if ($env:DATABASE_URL -and ($Url -eq $env:DATABASE_URL)) {
    throw "SAFETY BLOCK: TEST_DATABASE_URL matches DATABASE_URL. Refusing to proceed."
  }
}

Assert-SafeTestUrl $env:TEST_DATABASE_URL

$TestUrl = "postgresql://${User}:${Password}@127.0.0.1:${Port}/${Database}?schema=public"
Assert-SafeTestUrl $TestUrl

$dockerReady = $false
if ($Mode -eq 'auto' -or $Mode -eq 'docker') {
  try {
    docker info --format '{{.ServerVersion}}' 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { $dockerReady = $true }
  } catch { $dockerReady = $false }
}

if ($dockerReady -and $Mode -ne 'local') {
  Write-Host "[setup-test-db] Starting isolated Docker PostgreSQL container on 127.0.0.1:$Port..."
  $env:TEST_POSTGRES_PORT = "$Port"
  $env:TEST_POSTGRES_DB = $Database
  $env:TEST_POSTGRES_USER = $User
  $env:TEST_POSTGRES_PASSWORD = $Password
  docker compose -f "$PSScriptRoot\..\docker-compose.test.yml" up -d
  if ($LASTEXITCODE -ne 0) { throw "docker compose up failed." }

  for ($i = 1; $i -le 15; $i++) {
    docker exec apna-campus-postgres-test pg_isready -U $User -d $Database 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) {
      Write-Host "[setup-test-db] Docker PostgreSQL is READY."
      Write-Host "[setup-test-db] TEST_DATABASE_URL=$TestUrl"
      exit 0
    }
    Start-Sleep -Seconds 2
  }
  throw "Timed out waiting for Docker PostgreSQL readiness."
}

if ($Mode -eq 'docker') {
  throw "Docker Desktop daemon is not running. Start Docker Desktop or re-run with -Mode local."
}

$pgBin = Get-ChildItem "C:\Program Files\PostgreSQL" -Recurse -Depth 3 -Filter "pg_ctl.exe" -ErrorAction SilentlyContinue |
  Sort-Object FullName -Descending |
  Select-Object -First 1 |
  ForEach-Object { $_.DirectoryName }

if (-not $pgBin) {
  throw "Neither Docker daemon nor local PostgreSQL binaries were found. Install/start Docker Desktop or PostgreSQL 16+."
}

$resolvedData = [System.IO.Path]::GetFullPath($LocalDataDir)
if ($resolvedData -notmatch 'pgtest|test-db') {
  throw "SAFETY BLOCK: LocalDataDir must include 'pgtest' or 'test-db' to prevent touching real data directories."
}

if (-not (Test-Path (Join-Path $resolvedData "PG_VERSION"))) {
  New-Item -ItemType Directory -Force -Path $resolvedData | Out-Null
  $pwFile = Join-Path ([System.IO.Path]::GetTempPath()) "apna_pgtest_pw.tmp"
  Set-Content -Path $pwFile -Value $Password -NoNewline
  try {
    & "$pgBin\initdb.exe" -D $resolvedData -U $User --pwfile=$pwFile -A scram-sha-256 --encoding=UTF8 --locale=C
    if ($LASTEXITCODE -ne 0) { throw "initdb failed." }
  } finally {
    Remove-Item -Path $pwFile -Force -ErrorAction SilentlyContinue
  }
  Add-Content -Path (Join-Path $resolvedData "postgresql.conf") -Value "`nlisten_addresses = '127.0.0.1'`nport = $Port`n"
}

$logFile = Join-Path $resolvedData "pgtest.log"
& "$pgBin\pg_ctl.exe" -D $resolvedData -l $logFile start
if ($LASTEXITCODE -ne 0) { throw "pg_ctl start failed." }

for ($i = 1; $i -le 15; $i++) {
  & "$pgBin\pg_isready.exe" -h 127.0.0.1 -p $Port -U $User 2>$null | Out-Null
  if ($LASTEXITCODE -eq 0) { break }
  Start-Sleep -Seconds 1
}

$env:PGPASSWORD = $Password
& "$pgBin\psql.exe" -h 127.0.0.1 -p $Port -U $User -d postgres -v ON_ERROR_STOP=1 -c "SELECT 1 FROM pg_database WHERE datname = '$Database'" | Select-String -Quiet "1"
if (-not $?) {
  & "$pgBin\createdb.exe" -h 127.0.0.1 -p $Port -U $User $Database
}
Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

Write-Host "[setup-test-db] Local isolated PostgreSQL is READY at 127.0.0.1:$Port/$Database"
Write-Host "[setup-test-db] TEST_DATABASE_URL=$TestUrl"

