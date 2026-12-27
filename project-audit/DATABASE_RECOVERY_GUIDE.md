# APNA CAMPUS — Database Recovery Guide (Windows PowerShell)

**CRITICAL:** Always test restoration into an **isolated disposable local PostgreSQL database first**. Never restore directly over `apna_campus_dev`, `neondb`, or a live production database without explicit rollback approval and a fresh Neon backup branch.

---

## 1. Restore to an Isolated Local PostgreSQL Database

Start your isolated local PostgreSQL instance (Docker or local PG 18 on `127.0.0.1:5439`):

```powershell
powershell -ExecutionPolicy Bypass -File "d:\campus\scripts\setup-test-db.ps1"
```

Create a clean target database (e.g. `apna_restore_verify`), load `BACKUP_ENCRYPTION_KEY`, and restore:

```powershell
$kl = Get-Content "d:\campus\backend\.env.backup.key" | Select-Object -First 1
$env:BACKUP_ENCRYPTION_KEY = ($kl -replace '^BACKUP_ENCRYPTION_KEY=','').Trim('"')

powershell -ExecutionPolicy Bypass -File "d:\campus\scripts\database-restore.ps1" `
  -BackupFile "d:\campus\backups\<BACKUP_FILE>.dump.enc" `
  -TargetUrl "postgresql://apna_test:apna_test_local_only@127.0.0.1:5439/apna_restore_verify" `
  -ConfirmDisposableLocalTarget
```

---

## 2. Built-in Safety Guardrails in `database-restore.ps1`

- Refuses remote cloud hosts (`neon.tech`, `render.com`, `supabase.co`, `amazonaws.com`, `azure.com`, `googleapis.com`).
- Refuses non-localhost hosts and protected database names (`apna_campus_dev`, `neondb`).
- Requires explicit `-ConfirmDisposableLocalTarget`.
- Runs `verify-backup.ps1` before touching the target database.
- **Neon compatibility:** automatically filters Neon-proprietary `ALTER COLUMN ... SET (pg_attver=...)` lines (`1,807` lines on `apna_campus_dev`) so restores succeed cleanly on vanilla PostgreSQL 16–18.
- Deletes decrypted temporary `.dump` and `.sql` files in `finally {}`.

---

## 3. Post-Restore Verification Checklist

Run against the restored database:
- Application tables (excl. `_prisma_migrations`): **`134`**
- Enums: **`18`** | Foreign keys: **`65`** | Explicit indexes: **`228`**
- `_prisma_migrations` contains `20261222000000_baseline_v1` with `finished_at IS NOT NULL`
- Orphan checks return `0` for `Student.userId`, `Faculty.userId`, `Hod.userId`
- Clean up test cluster when done:
  ```powershell
  powershell -ExecutionPolicy Bypass -File "d:\campus\scripts\cleanup-test-db.ps1" -RemoveData
  ```

