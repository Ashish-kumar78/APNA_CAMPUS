# APNA CAMPUS — Isolated Test PostgreSQL Verification Script (Phase 0.4A.1)
# Verifies connectivity and metadata counts on localhost test DB only.

param(
  [int]$Port = 5439,
  [string]$Database = 'apna_campus_test',
  [string]$User = 'apna_test',
  [string]$Password = 'apna_test_local_only'
)

$ErrorActionPreference = 'Stop'

if ($env:TEST_DATABASE_URL) {
  if ($env:TEST_DATABASE_URL -match 'neon\.tech|render\.com|supabase\.co|amazonaws\.com') {
    throw "SAFETY BLOCK: TEST_DATABASE_URL references a cloud/production host."
  }
  if ($env:TEST_DATABASE_URL -notmatch '127\.0\.0\.1|localhost') {
    throw "SAFETY BLOCK: TEST_DATABASE_URL must target localhost only."
  }
}

$dockerRunning = $false
try {
  docker ps --filter "name=apna-campus-postgres-test" --format '{{.Names}}' 2>$null | Select-String -Quiet 'apna-campus-postgres-test'
  if ($LASTEXITCODE -eq 0) { $dockerRunning = $true }
} catch { $dockerRunning = $false }

$sql = @"
SELECT 'tables' AS metric, count(*)::text AS value FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
UNION ALL
SELECT 'enums', count(*)::text FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typtype = 'e' AND n.nspname = 'public'
UNION ALL
SELECT 'foreign_keys', count(*)::text FROM information_schema.table_constraints WHERE constraint_schema = 'public' AND constraint_type = 'FOREIGN KEY'
UNION ALL
SELECT 'indexes', count(*)::text FROM pg_indexes WHERE schemaname = 'public';
"@

if ($dockerRunning) {
  docker exec -e PGPASSWORD=$Password apna-campus-postgres-test psql -U $User -d $Database -c $sql
  exit $LASTEXITCODE
}

$pgBin = Get-ChildItem "C:\Program Files\PostgreSQL" -Recurse -Depth 3 -Filter "psql.exe" -ErrorAction SilentlyContinue |
  Sort-Object FullName -Descending |
  Select-Object -First 1 |
  ForEach-Object { $_.DirectoryName }

if (-not $pgBin) {
  throw "Neither apna-campus-postgres-test container nor local psql.exe was found."
}

& "$pgBin\pg_isready.exe" -h 127.0.0.1 -p $Port -U $User
if ($LASTEXITCODE -ne 0) { throw "PostgreSQL is not reachable at 127.0.0.1:$Port" }

$env:PGPASSWORD = $Password
try {
  & "$pgBin\psql.exe" -h 127.0.0.1 -p $Port -U $User -d $Database -v ON_ERROR_STOP=1 -c $sql
} finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}

