# APNA CAMPUS — Database Backup Guide (Windows PowerShell)

All backups use **PostgreSQL custom format (`pg_dump -Fc`)**, **OpenSSL AES-256-CBC + PBKDF2 (200,000 iterations)** encryption, and **SHA-256 checksums**. Unencrypted `.dump` files are automatically deleted immediately after encryption. `backups/` and `*.env.backup.key` are gitignored.

---

## 1. Create an Encrypted Backup

```powershell
# Load your local backup passphrase (stored in gitignored backend/.env.backup.key)
$kl = Get-Content "d:\campus\backend\.env.backup.key" | Select-Object -First 1
$env:BACKUP_ENCRYPTION_KEY = ($kl -replace '^BACKUP_ENCRYPTION_KEY=','').Trim('"')

# Run backup using unpooled DIRECT_URL (recommended for pg_dump)
powershell -ExecutionPolicy Bypass -File "d:\campus\scripts\database-backup.ps1" `
  -SourceUrlEnv DIRECT_URL `
  -Prefix apna_campus_dev `
  -RetentionDays 30
```

Outputs created in `d:\campus\backups\`:
- `apna_campus_dev_YYYYMMDD_HHMMSS.dump.enc` (encrypted archive)
- `apna_campus_dev_YYYYMMDD_HHMMSS.dump.enc.sha256` (integrity checksum)
- `backup.log` (timestamped execution & retention log; zero credentials logged)

---

## 2. Verify Backup Integrity

```powershell
powershell -ExecutionPolicy Bypass -File "d:\campus\scripts\verify-backup.ps1" `
  -BackupFile "d:\campus\backups\<BACKUP_FILE>.dump.enc"
```

Checks:
1. SHA-256 checksum matches `.sha256` sidecar file.
2. OpenSSL decryption succeeds with `BACKUP_ENCRYPTION_KEY`.
3. `pg_restore --list` parses archive TOC cleanly (reports table, type, and FK counts).
4. Temporary decrypted `.dump` file is deleted immediately in `finally {}`.

---

## 3. Security Rules

- **Never** commit `backups/`, `*.dump`, `*.dump.enc`, `*.sha256`, or `.env.backup.key`.
- **Never** store the encryption key inside the same folder/cloud bucket as the backups.
- In-app simulated backup endpoints (`POST /api/admin/backups/*`) are **intentionally disabled**.

