# APNA CAMPUS — Neon Database Read-Only Audit (Phase 0.4B)

**Date:** 22 December 2026  
**Safety Mode:** Strictly read-only (`SET TRANSACTION READ ONLY` inside Prisma interactive transaction). Zero DDL/DML writes, zero credentials printed, zero PII queried.

---

## 1. Pre-Execution Review of [neon-readonly-audit.sql](file:///d:/campus/scripts/neon-readonly-audit.sql)

Verified all 10 sections of `scripts/neon-readonly-audit.sql`:
- **Write statements (`INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `TRUNCATE`, `CREATE`):** **0** (100% pure `SELECT` metadata & aggregate queries).
- **Personal information (`email`, `phone`, `passwordHash`, Aadhaar, bank details, student names):** **0** columns selected.
- **Section 8 expected table list:** Verified complete (**134** expected Prisma tables matching `backend/prisma/schema.prisma`).

---

## 2. Environment Configuration Shape Check (Credentials Redacted)

| File | `DATABASE_URL` | `DIRECT_URL` | `TEST_DATABASE_URL` |
|---|---|---|---|
| Root `.env` | Set (`postgresql://`, localhost, no SSL) | Unset | Unset |
| `backend/.env` | Set (`postgresql://`, Neon `-pooler.`, `sslmode=require`) | **Unset** | **Unset** |
| `frontend/.env` | Unset | Unset | Unset |

*No credentials, tokens, or full connection strings were printed or committed.*

---

## 3. Read-Only Execution Result Against Existing Neon Database

- **Attempt 1 (Sandboxed):** Unreachable (`Can't reach database server` on port `5432` — expected; sandbox has no outbound network).
- **Attempt 2 (Direct Network, Read-Only Transaction):** **UNREACHABLE** — `Can't reach database server at <configured-neon-pooler-host>:5432`.
- **DNS Resolution Probe:** `Resolve-DnsName` returned **no records** (exit `1`) for both the pooled (`-pooler.`) and direct hostnames of the configured endpoint.

### Possible Causes (Check in Neon Console)
1. The Neon project or endpoint referenced in `backend/.env` was **deleted, renamed, or replaced** in the Neon dashboard.
2. Temporary DNS / outbound network outage on the local network or ISP.
3. Firewall/router blocking DNS lookup or outbound TCP port `5432`.

---

## 4. Live Neon Metadata Summary (Honest Reporting)

| Metric | Live Neon Value |
|---|---|
| Total existing tables | **UNVERIFIED (endpoint unreachable)** |
| Total expected tables (`backend/prisma/schema.prisma`) | **134** |
| Missing tables | **UNVERIFIED** *(62 missing in legacy 14-migration chain)* |
| Unexpected tables | **UNVERIFIED** |
| Existing enums | **UNVERIFIED** *(6 in legacy 12-valid chain; 18 expected)* |
| Foreign keys | **UNVERIFIED** *(31 in legacy chain; 65 expected)* |
| Indexes | **UNVERIFIED** *(189 in legacy chain; 228 explicit / 362 total expected)* |
| `_prisma_migrations` history / failed migrations | **UNVERIFIED** |
| Aggregate row counts & orphan counts | **UNVERIFIED** |

---

## 5. Manual Run Command (Once Neon Endpoint Is Active)

When you have a valid read-only Neon URL in your terminal (never share it in chat):

```powershell
psql "$env:NEON_READONLY_URL" -v ON_ERROR_STOP=1 -f scripts/neon-readonly-audit.sql
```

*(Note: Since the existing Neon database contains only dummy hackathon data and the configured endpoint does not resolve, the recommended path is creating a fresh database `apna_campus_dev` per [CLEAN_INSTALLATION_PLAN.md](./CLEAN_INSTALLATION_PLAN.md).)*

