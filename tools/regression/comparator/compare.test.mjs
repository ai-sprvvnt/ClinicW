import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { compareCandidateRuns, loadAndValidate, REQUIRED } from './compare.mjs';

const target = { database: 'clinicwise_sec01_g1c_test', role: 'cw_g1c_app_test', publishedPort: 55918 };
const rows = () => REQUIRED.map(id => ({
  id, group: id.slice(0, 3), classification: id === 'T14-A' ? 'PENDIENTE_MANUAL' : id === 'T07-B' ? 'FALLO_PREEXISTENTE' : id === 'T13-A' ? 'CAMBIO_INTENCIONAL_APROBADO_D1_D1.1' : 'PASS', expected: {}, actual: {}, note: '',
}));
function runDoc(id, overrides = {}) {
  const observed = rows();
  const find = key => observed.find(x => x.id === key);
  find('T01-A').actual = { valid: { status: 200 }, invalid: { status: 401 }, missing: { status: 401 } };
  find('T06-A').actual = { create: 200, persisted: true, overlap: 409, adjacent: 200 };
  find('T07-B').actual = { fivePairs: Array.from({ length: 5 }, () => [200, 200]) };
  find('T09-A').actual = { agenda: 200, bookings: 200, bookingCount: 1 };
  find('T11-A').actual = { catalogRowsBefore: 0, catalogRowsAfter: 6 };
  const methods = Object.fromEntries(['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'].map(method => [method, Object.fromEntries(['anonymous','authenticated'].map(side => [side, { status: 404, location: null, cacheControl: 'no-store', setCookie: null, bodyBytes: method === 'HEAD' ? 0 : 21, body: method === 'HEAD' ? null : { error: 'Not Found' } }]))]));
  find('T13-A').actual = { methods, allMethods404: true, noRedirects: true, noStore: true, headBodyEmpty: true, genericBody: true, noSetCookie: true, noSideEffects: true, geminiKeyEmpty: true, noMockResponse: true };
  const run = {
    runId: id, environment: 'candidate', intentionalChange: 'D1_GENKIT_REMOVAL_D1_1',
    identity: { databaseHost: '127.0.0.1', databasePort: target.publishedPort, databaseName: target.database, applicationRole: target.role },
    db: { database: target.database, role: target.role, port: 5432 },
    migrations: Array.from({ length: 9 }, (_, i) => ({ name: `migration-${i}`, finished: true, rolledBack: false })), observed,
  };
  return [{ ...run, ...(overrides.run || {}) }, { runId: id, setupErrorClass: null, cleanup: { errors: [], skipped: [], countsAfter: { users: 0, bookings: 0 }, ...(overrides.cleanup || {}) }, observed }];
}
async function makeMeta(root, name, doc = runDoc(name)) {
  const dir = path.join(root, name); await mkdir(dir, { recursive: true });
  const observedFile = path.join(dir, 'observed.json'); const tapFile = path.join(dir, 'tap.log');
  await writeFile(observedFile, JSON.stringify(doc)); await writeFile(tapFile, '# pass 1\n# fail 0\n');
  return { runId: name, exitCode: 0, observedFile, tapFile, target };
}
async function pair(t, mutations = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'clinicwise-comparator-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const refs = [await makeMeta(root, 'ref-a'), await makeMeta(root, 'ref-b')];
  const candidates = [await makeMeta(root, 'candidate-a', mutations.a || runDoc('candidate-a')), await makeMeta(root, 'candidate-b', mutations.b || runDoc('candidate-b'))];
  return { root, refs, candidates };
}

test('01 positive: compatible runs tolerate documented concurrency and agenda variation', async t => {
  const p = await pair(t); const doc = JSON.parse(await (await import('node:fs/promises')).readFile(p.candidates[0].observedFile, 'utf8'));
  doc[0].observed.find(x => x.id === 'T07-B').actual.fivePairs[0] = [200, 409];
  doc[0].observed.find(x => x.id === 'T09-A').actual.bookingCount = 2;
  const reverseKeys = value => Array.isArray(value) ? value.map(reverseKeys) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).reverse().map(([k,v]) => [k, reverseKeys(v)])) : value;
  doc[0].observed.find(x => x.id === 'T13-A').actual = reverseKeys(doc[0].observed.find(x => x.id === 'T13-A').actual);
  doc[1].observed = doc[0].observed;
  await writeFile(p.candidates[0].observedFile, JSON.stringify(doc));
  const result = await compareCandidateRuns(p.refs, p.candidates);
  assert.equal(result.compatible, true);
});

test('02 negative: changed PASS authentication response is rejected', async t => {
  const p = await pair(t); const doc = JSON.parse(await (await import('node:fs/promises')).readFile(p.candidates[0].observedFile, 'utf8'));
  doc[0].observed.find(x => x.id === 'T01-A').actual.valid.status = 500; await writeFile(p.candidates[0].observedFile, JSON.stringify(doc));
  await assert.rejects(() => loadAndValidate(p.candidates[0], 'candidate'), /authentication effect mismatch/);
});

test('03 negative: absent case is rejected', async t => {
  const p = await pair(t); const doc = JSON.parse(await (await import('node:fs/promises')).readFile(p.candidates[0].observedFile, 'utf8'));
  doc[0].observed = doc[0].observed.filter(x => x.id !== 'T06-A'); await writeFile(p.candidates[0].observedFile, JSON.stringify(doc));
  await assert.rejects(() => loadAndValidate(p.candidates[0], 'candidate'), /missing, duplicate/);
});

test('04 negative: duplicate case is rejected', async t => {
  const p = await pair(t); const doc = JSON.parse(await (await import('node:fs/promises')).readFile(p.candidates[0].observedFile, 'utf8'));
  doc[0].observed.push(structuredClone(doc[0].observed[0])); await writeFile(p.candidates[0].observedFile, JSON.stringify(doc));
  await assert.rejects(() => loadAndValidate(p.candidates[0], 'candidate'), /missing, duplicate/);
});

test('05 negative: false persisted booking effect is rejected', async t => {
  const p = await pair(t); const doc = JSON.parse(await (await import('node:fs/promises')).readFile(p.candidates[0].observedFile, 'utf8'));
  doc[0].observed.find(x => x.id === 'T06-A').actual.persisted = false; await writeFile(p.candidates[0].observedFile, JSON.stringify(doc));
  await assert.rejects(() => loadAndValidate(p.candidates[0], 'candidate'), /booking persistence/);
});

test('06 negative: TAP success marker cannot be omitted', async t => {
  const p = await pair(t); await writeFile(p.candidates[0].tapFile, '# pass 1\n');
  await assert.rejects(() => loadAndValidate(p.candidates[0], 'candidate'), /TAP failure/);
});

test('07 negative: nonzero runner exit is rejected', async t => {
  const p = await pair(t); p.candidates[0].exitCode = 1;
  await assert.rejects(() => loadAndValidate(p.candidates[0], 'candidate'), /nonzero/);
});

test('08 negative: setup error is rejected even with a successful TAP summary', async t => {
  const p = await pair(t); const doc = JSON.parse(await (await import('node:fs/promises')).readFile(p.candidates[0].observedFile, 'utf8'));
  doc.at(-1).setupErrorClass = 'Error'; await writeFile(p.candidates[0].observedFile, JSON.stringify(doc));
  await assert.rejects(() => loadAndValidate(p.candidates[0], 'candidate'), /setupError/);
});

test('09 negative: cleanup errors, skipped rows, and remaining rows each reject', async t => {
  for (const cleanup of [{ errors: [{ kind: 'fixture' }] }, { skipped: [{ kind: 'fixture' }] }, { countsAfter: { users: 1 } }]) {
    const p = await pair(t); const doc = runDoc('candidate-a', { cleanup });
    await writeFile(p.candidates[0].observedFile, JSON.stringify(doc));
    await assert.rejects(() => loadAndValidate(p.candidates[0], 'candidate'), /cleanup errors|post-cleanup/);
  }
});

test('10 negative: unexpected database identity or port rejects', async t => {
  const p = await pair(t); const doc = JSON.parse(await (await import('node:fs/promises')).readFile(p.candidates[0].observedFile, 'utf8'));
  doc[0].identity.databasePort = 55624; await writeFile(p.candidates[0].observedFile, JSON.stringify(doc));
  await assert.rejects(() => loadAndValidate(p.candidates[0], 'candidate'), /configured database target mismatch/);
});

test('11 negative: the retired D1.1 endpoint cannot redirect or lose its intentional-change classification', async t => {
  const p = await pair(t); const doc = JSON.parse(await (await import('node:fs/promises')).readFile(p.candidates[0].observedFile, 'utf8'));
  const row = doc[0].observed.find(x => x.id === 'T13-A'); row.actual.methods.GET.anonymous.status = 307;
  await writeFile(p.candidates[0].observedFile, JSON.stringify(doc));
  await assert.rejects(() => loadAndValidate(p.candidates[0], 'candidate'), /D1.1 endpoint tombstone/);
});
