const fs = require('fs');
const path = require('path');

const invPath = path.resolve(__dirname, 'model_inventory.json');
const outPath = path.resolve(__dirname, '../../../project-audit/DATABASE_MODEL_INVENTORY.md');
const inv = JSON.parse(fs.readFileSync(invPath, 'utf8'));

const lines = [
  '# APNA CAMPUS — Complete Database Model Inventory (134 Models)',
  '',
  '**Source Schema:** `backend/prisma/schema.prisma` (Prisma `5.22.0`)  ',
  '**Proposed Fresh-Install Baseline:** `backend/prisma/migrations_review/proposed_fresh_install_baseline.sql` (**134/134 tables, 18/18 enums, 65 FKs, 228 indexes**)  ',
  '**Live DB Execution:** **UNVERIFIED** (no isolated PostgreSQL server or `TEST_DATABASE_URL` available; live Neon untouched).',
  '',
  '| Model Name | Expected Table | Migration Present | Relationship Status | Issue | Proposed Fix | Verification Status |',
  '|---|---|---|---|---|---|---|',
];

for (const m of inv) {
  const rel = m.isolated
    ? 'Isolated (0 FK in/out)'
    : `Linked (${m.outgoingRelations} out, ${m.incomingRelations} in)`;
  const issues = [];
  if (!m.migrated) issues.push('Missing from legacy migrations');
  if (m.isolated) issues.push('No FK constraints');
  if (m.indexes === 0) issues.push('No @@index');
  if (m.floats && m.floats.length) issues.push(`Float metrics: ${m.floats.join(', ')}`);
  if (m.stringDates && m.stringDates.length) issues.push(`String dates (${m.stringDates.length})`);
  if (m.cascades > 0) issues.push(`Cascade delete (${m.cascades})`);

  const fixes = [];
  if (!m.migrated) fixes.push('Include in Phase 0.4B baseline/reconciliation');
  if (m.isolated) fixes.push('Add FKs & normalize');
  if (m.indexes === 0) fixes.push('Add query indexes');
  if (m.floats && m.floats.length) fixes.push('Migrate money to Decimal(12,2)');
  if (m.stringDates && m.stringDates.length) fixes.push('Convert to DateTime/Date');

  lines.push(
    `| \`${m.model}\` | \`${m.table}\` | ${m.migrated ? 'Yes (legacy)' : '**No** (in review SQL)'} | ${rel} | ${issues.length ? issues.join('; ') : 'None flagged'} | ${fixes.length ? fixes.join('; ') : 'Monitor'} | Static validated (live DB unverified) |`,
  );
}

fs.writeFileSync(outPath, lines.join('\n') + '\n', 'utf8');
console.log('Wrote DATABASE_MODEL_INVENTORY.md with rows:', inv.length);

