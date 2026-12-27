const fs = require('fs');
const path = require('path');

const schemaPath = path.resolve(__dirname, '..', 'schema.prisma');
const migDir = path.resolve(__dirname, '..', 'migrations');

const schema = fs.readFileSync(schemaPath, 'utf8');
const models = [];
const enums = [];
const lines = schema.split(/\r?\n/);
let cur = null;

for (const line of lines) {
  const m = line.match(/^\s*model\s+(\w+)\s*\{/);
  const e = line.match(/^\s*enum\s+(\w+)\s*\{/);
  if (m) {
    cur = {
      type: 'model',
      name: m[1],
      table: m[1],
      relations: 0,
      fkFields: [],
      uniques: 0,
      indexes: 0,
      floats: [],
      stringDates: [],
      defaults: [],
      cascades: 0,
      hasCreatedAt: false,
      body: [],
    };
    continue;
  }
  if (e) {
    cur = { type: 'enum', name: e[1], values: [] };
    continue;
  }
  if (cur && /^\s*\}/.test(line)) {
    if (cur.type === 'model') models.push(cur);
    else enums.push(cur);
    cur = null;
    continue;
  }
  if (!cur) continue;
  if (cur.type === 'enum') {
    const v = line.trim().split(/\s+/)[0];
    if (v && !v.startsWith('//') && !v.startsWith('@@')) cur.values.push(v);
  } else {
    cur.body.push(line);
    const mapM = line.match(/@@map\("([^"]+)"\)/);
    if (mapM) cur.table = mapM[1];
    if (/@relation\(/.test(line)) {
      cur.relations++;
      if (/onDelete:\s*Cascade/.test(line)) cur.cascades++;
      const fm = line.match(/fields:\s*\[([^\]]+)\]/);
      if (fm) cur.fkFields.push(fm[1].trim());
    }
    if (/@unique\b/.test(line) || /@@unique\b/.test(line)) cur.uniques++;
    if (/@@index\b/.test(line)) cur.indexes++;
    if (/\bcreatedAt\b/.test(line)) cur.hasCreatedAt = true;
    if (/\bFloat\b/.test(line) && /(amount|fee|cost|price|total|balance|dues|fare|fine|salary|budget|weightage|cgpa|sgpa|percentage)/i.test(line)) {
      cur.floats.push(line.trim().split(/\s+/)[0]);
    }
    if (/\bString\b/.test(line) && /(date|dob|time|expiry|at|changedat|submitteddate|lastserviced|orderedat|lecturedate)/i.test(line.trim().split(/\s+/)[0])) {
      cur.stringDates.push(line.trim().split(/\s+/)[0]);
    }
    if (/@default\("[^"]+"\)/.test(line)) {
      cur.defaults.push(line.trim());
    }
  }
}

// Track incoming relations across models
const incomingCount = {};
for (const m of models) incomingCount[m.name] = 0;
const modelNames = new Set(models.map((m) => m.name));
for (const m of models) {
  for (const l of m.body) {
    if (/@relation\(/.test(l)) {
      const ref = l.trim().split(/\s+/)[1]?.replace(/[?[\]]/g, '');
      if (ref && modelNames.has(ref) && ref !== m.name) {
        incomingCount[ref]++;
      }
    }
  }
}

// Parse all migration SQL files in chronological order
const dirs = fs.readdirSync(migDir).filter((d) => fs.statSync(path.join(migDir, d)).isDirectory()).sort();
const createdTables = new Set();
const createdEnums = {};
const tableSoFar = new Set();
const seenCols = {};
const badAlters = [];
const dupAdds = [];
const dupTimestamps = [];
const tsSeen = {};

for (const d of dirs) {
  const ts = d.split('_')[0];
  if (tsSeen[ts]) dupTimestamps.push(`${tsSeen[ts]} <-> ${d}`);
  tsSeen[ts] = d;

  const f = path.join(migDir, d, 'migration.sql');
  if (!fs.existsSync(f)) continue;
  const sql = fs.readFileSync(f, 'utf8');

  for (const m of sql.matchAll(/CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+"([^"]+)"/gi)) {
    createdTables.add(m[1]);
    tableSoFar.add(m[1]);
  }
  for (const em of sql.matchAll(/CREATE\s+TYPE\s+"([^"]+)"\s+AS\s+ENUM\s*\(([^)]+)\)/gi)) {
    createdEnums[em[1]] = em[2].split(',').map((s) => s.trim().replace(/^'|'$/g, ''));
  }
  for (const ae of sql.matchAll(/ALTER\s+TYPE\s+"([^"]+)"\s+ADD\s+VALUE(?:\s+IF\s+NOT\s+EXISTS)?\s+'([^']+)'/gi)) {
    if (!createdEnums[ae[1]]) createdEnums[ae[1]] = [];
    if (!createdEnums[ae[1]].includes(ae[2])) createdEnums[ae[1]].push(ae[2]);
  }

  for (const stmt of sql.split(';')) {
    const am = stmt.match(/ALTER\s+TABLE\s+"([^"]+)"([\s\S]*)/i);
    if (!am) continue;
    const tbl = am[1];
    const body = am[2];
    if (!tableSoFar.has(tbl)) {
      badAlters.push(`${d}: ALTER TABLE "${tbl}" before CREATE TABLE`);
    }
    for (const cm of body.matchAll(/ADD\s+COLUMN\s+(?!IF\s+NOT\s+EXISTS\b)"([^"]+)"/gi)) {
      const key = `${tbl}.${cm[1]}`;
      if (seenCols[key]) dupAdds.push(`${d}: duplicate ADD COLUMN ${key} (first in ${seenCols[key]})`);
      seenCols[key] = d;
    }
    for (const cm of body.matchAll(/ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+"([^"]+)"/gi)) {
      const key = `${tbl}.${cm[1]}`;
      if (!seenCols[key]) seenCols[key] = d;
    }
  }
}

const missingTables = models.filter((m) => !createdTables.has(m.table)).map((m) => ({
  model: m.name,
  table: m.table,
}));
const isolatedModels = models.filter((m) => m.relations === 0 && incomingCount[m.name] === 0).map((m) => m.name);

const enumDrift = [];
for (const e of enums) {
  const migVals = createdEnums[e.name] || [];
  const missingVals = e.values.filter((v) => !migVals.includes(v));
  if (missingVals.length > 0) enumDrift.push({ enum: e.name, missingInMigrations: missingVals });
}

const summary = {
  totalModels: models.length,
  totalEnums: enums.length,
  totalMigrations: dirs.length,
  totalCreatedTablesInMigrations: createdTables.size,
  missingTablesCount: missingTables.length,
  isolatedModelsCount: isolatedModels.length,
  modelsWithNoIndexCount: models.filter((m) => m.indexes === 0).length,
  modelsWithFloatMetricsCount: models.filter((m) => m.floats.length > 0).length,
  modelsWithStringDatesCount: models.filter((m) => m.stringDates.length > 0).length,
  modelsWithCascadeCount: models.filter((m) => m.cascades > 0).length,
  dupTimestamps,
  badAlters,
  dupAdds,
  enumDrift,
  missingTables,
};

fs.writeFileSync(path.join(__dirname, 'static_audit.json'), JSON.stringify(summary, null, 2));
fs.writeFileSync(
  path.join(__dirname, 'model_inventory.json'),
  JSON.stringify(
    models.map((m) => ({
      model: m.name,
      table: m.table,
      migrated: createdTables.has(m.table),
      outgoingRelations: m.relations,
      incomingRelations: incomingCount[m.name],
      isolated: m.relations === 0 && incomingCount[m.name] === 0,
      uniques: m.uniques,
      indexes: m.indexes,
      cascades: m.cascades,
      floats: m.floats,
      stringDates: m.stringDates,
      stringDefaults: m.defaults.length,
    })),
    null,
    2,
  ),
);

console.log(JSON.stringify({ ...summary, missingTables: `${missingTables.length} tables` }, null, 2));

