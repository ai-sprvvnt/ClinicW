import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const expectedManifest = '258c897eefe83eff9757ffdb7f64b452ce7f1ab8f03ca784a66f335c153ffcac';
const output = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'c3-r3-reference.json');
const sourceRoot = process.argv[2] && path.resolve(process.argv[2]);
if (!sourceRoot) throw new Error('Usage: node tools/regression/references/build-c3-reference.mjs <C3-R3 evidence directory>');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const manifestBytes = await readFile(path.join(sourceRoot, 'evidence-manifest-final-v5.json'));
if (sha(manifestBytes) !== expectedManifest) throw new Error('C3-R3 evidence manifest hash mismatch');
const manifest = JSON.parse(manifestBytes);
const files = new Map(manifest.files.map(row => [row.path.replaceAll('\\', '/'), row]));
const zeroCounts = {};
const runs = [];
for (const [label, folder] of [['r1','r3a'],['r2','r3b']]) {
  const relative = `comparator/inputs/${folder}/observed.json`;
  const bytes = await readFile(path.join(sourceRoot, relative));
  const recorded = files.get(relative);
  if (!recorded || sha(bytes) !== recorded.sha256) throw new Error(`Certified input hash mismatch: ${relative}`);
  const raw = JSON.parse(bytes);
  if (!Array.isArray(raw) || raw.length < 2) throw new Error(`Invalid reference input: ${relative}`);
  const source = raw[0], cleanup = raw.at(-1)?.cleanup;
  if (!cleanup || cleanup.errors?.length || cleanup.skipped?.length || Object.values(cleanup.countsAfter || {}).some(Number)) throw new Error(`Reference cleanup is not certified clean: ${label}`);
  if (source.observed.length !== 20 || source.observed.some(row => /password|token|secret|credential/i.test(JSON.stringify(row)))) throw new Error(`Reference is incomplete or includes secret-like data: ${label}`);
  for (const key of Object.keys(cleanup.countsAfter)) zeroCounts[key] = 0;
  const identity = {
    environment: 'candidate', kind: 'candidate',
    databaseHost: '127.0.0.1', databasePort: 55624, databaseName: 'clinicwise_sec01_candidate',
    applicationRole: 'clinicwise_candidate_app', migratorRole: 'clinicwise_candidate_migrator',
    shadowDatabase: 'clinicwise_sec01_candidate_shadow', eceEnabled: false, geminiKeyEmpty: true,
  };
  runs.push({
    label, sourcePath: relative, sourceSha256: recorded.sha256,
    run: { runId: source.runId, environment: 'candidate', intentionalChange: 'D1_GENKIT_REMOVAL_D1_1', identity, db: { database: 'clinicwise_sec01_candidate', role: 'clinicwise_candidate_app', port: 5432 }, migrations: source.migrations, observed: source.observed },
    target: { database: 'clinicwise_sec01_candidate', role: 'clinicwise_candidate_app', publishedPort: 55624 },
  });
}
const data = { schema: 'clinicwise-regression-reference-v1', sourceManifestSha256: expectedManifest, provenance: 'Two certified C3-R3 candidate runs, reduced to 20 observed case rows each; fixture journal, cleanup IDs, application paths and process logs omitted.', zeroCounts, runs };
await writeFile(output, `${JSON.stringify(data, null, 2)}\n`, { flag: 'wx' });
console.log(JSON.stringify({ output, runs: runs.map(x => ({ label: x.label, cases: x.run.observed.length, sourceSha256: x.sourceSha256 })), outputSha256: sha(await readFile(output)) }, null, 2));
