const fs = require('fs');
const path = require('path');

const dir = __dirname;
const baselinePath = path.join(dir, 'proposed_fresh_install_baseline.sql');
const rawBuf = fs.readFileSync(baselinePath);
// Handle UTF-16 or UTF-8 produced by PowerShell Out-File
const sql = rawBuf[0] === 0xff && rawBuf[1] === 0xfe
  ? rawBuf.toString('utf16le')
  : rawBuf.toString('utf8').replace(/^\uFEFF/, '');

const inv = JSON.parse(fs.readFileSync(path.join(dir, 'model_inventory.json'), 'utf8'));

// Verify proposed_fresh_install_baseline.sql covers ALL 134 models & 18 enums
const createdInBaseline = new Set();
for (const m of sql.matchAll(/CREATE\s+TABLE\s+"([^"]+)"/gi)) {
  createdInBaseline.add(m[1]);
}
const enumsInBaseline = new Set();
for (const m of sql.matchAll(/CREATE\s+TYPE\s+"([^"]+)"\s+AS\s+ENUM/gi)) {
  enumsInBaseline.add(m[1]);
}
const fkInBaseline = (sql.match(/ADD\s+CONSTRAINT\s+"[^"]+"\s+FOREIGN\s+KEY/gi) || []).length;
const idxInBaseline = (sql.match(/CREATE\s+(?:UNIQUE\s+)?INDEX\s+"/gi) || []).length;

const missingFromBaseline = inv.filter((m) => !createdInBaseline.has(m.table)).map((m) => `${m.model} (${m.table})`);

// Generate proposed idempotent reconciliation SQL (REVIEW ONLY — never auto-applied!)
const header = [
  '-- ============================================================================',
  '-- APNA CAMPUS — PROPOSED IDEMPOTENT ADDITIVE RECONCILIATION SQL',
  '-- STATUS: REVIEW ONLY — DO NOT RUN ON LIVE NEON WITHOUT PHASE 0.4B APPROVAL',
  '-- PREREQUISITE: Take a full Neon branch / pg_dump backup before any execution.',
  '-- Generated offline from backend/prisma/schema.prisma (Prisma 5.22.0).',
  '-- ============================================================================',
  '',
].join('\n');

const idempotent = sql
  .replace(/^CREATE TABLE "([^"]+)"/gm, 'CREATE TABLE IF NOT EXISTS "$1"')
  .replace(/^CREATE UNIQUE INDEX "([^"]+)"/gm, 'CREATE UNIQUE INDEX IF NOT EXISTS "$1"')
  .replace(/^CREATE INDEX "([^"]+)"/gm, 'CREATE INDEX IF NOT EXISTS "$1"')
  .replace(
    /(CREATE TYPE "[^"]+" AS ENUM \([\s\S]*?\);)/g,
    (m) => `DO $$ BEGIN\n  ${m}\nEXCEPTION WHEN duplicate_object THEN NULL;\nEND $$;`,
  )
  .replace(
    /(ALTER TABLE "[^"]+" ADD CONSTRAINT "[^"]+" FOREIGN KEY [\s\S]*?;)/g,
    (m) => `DO $$ BEGIN\n  ${m}\nEXCEPTION WHEN duplicate_object THEN NULL;\nEND $$;`,
  );

fs.writeFileSync(path.join(dir, 'proposed_idempotent_reconciliation.sql'), header + idempotent, 'utf8');

const check = {
  baselineBytes: sql.length,
  expectedModels: inv.length,
  tablesInBaseline: createdInBaseline.size,
  enumsInBaseline: enumsInBaseline.size,
  foreignKeysInBaseline: fkInBaseline,
  indexesInBaseline: idxInBaseline,
  missingFromBaseline,
  coveragePercent: Number(((createdInBaseline.size / inv.length) * 100).toFixed(1)),
};

fs.writeFileSync(path.join(dir, 'baseline_verification.json'), JSON.stringify(check, null, 2));
console.log(JSON.stringify(check, null, 2));

