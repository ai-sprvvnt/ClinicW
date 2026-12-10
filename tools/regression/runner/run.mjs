import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { randomBytes, createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { compareCandidateRuns, loadAndValidate } from '../comparator/compare.mjs';

const suiteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(suiteRoot, '../..');
const policy = JSON.parse(await readFile(path.join(suiteRoot, 'config', 'policy.json'), 'utf8'));
const envRequired = name => {
  const v = process.env[name];
  if (!v || !v.trim()) throw new Error(`Required G1-C setting is absent: ${name}`);
  return v.trim();
};
function protectedPort(port) { return policy.protectedPorts.includes(Number(port)); }
async function canBind(port) {
  const server = createServer();
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  await new Promise(resolve => server.close(resolve));
}
function capture(command, args, { cwd, env, timeoutMs = 600_000 }) {
  const child = spawn(command, args, { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const stdout = [], stderr = [];
  child.stdout.on('data', b => stdout.push(b)); child.stderr.on('data', b => stderr.push(b));
  const timer = setTimeout(() => child.kill(), timeoutMs);
  return new Promise((resolve, reject) => {
    child.once('error', e => { clearTimeout(timer); reject(e); });
    child.once('exit', code => { clearTimeout(timer); resolve({ code: code ?? 1, stdout: Buffer.concat(stdout), stderr: Buffer.concat(stderr) }); });
  });
}

let app;
let server;
let shutdownError;
const started = new Date().toISOString();
const artifactRoot = path.resolve(envRequired('CW_ARTIFACT_ROOT'));
const appRoot = path.resolve(envRequired('CW_REGRESSION_APP_ROOT'));
const baseUrl = new URL(envRequired('CW_REGRESSION_BASE_URL'));
const pgPort = Number(envRequired('CW_EXPECT_DB_PORT'));
const httpPort = Number(baseUrl.port);
const allowedLock = envRequired('CW_EXPECT_LOCK_SHA256').toLowerCase();
const processSummary = { processExecPath: process.execPath, processVersion: process.version, appRoot, baseUrl: baseUrl.toString(), pgPort, httpPort };

try {
  if (process.version !== 'v24.23.0') throw new Error(`Runtime mismatch: ${process.version}`);
  const runtimeRoot = path.resolve(envRequired('CW_NODE24_RUNTIME_ROOT'));
  if (path.dirname(process.execPath).toLowerCase() !== runtimeRoot.toLowerCase()) throw new Error('Runner process.execPath is outside the selected portable runtime');
  if (baseUrl.protocol !== 'http:' || baseUrl.hostname !== '127.0.0.1' || !httpPort || protectedPort(httpPort)) throw new Error('Application URL must use an unprotected loopback port');
  if (protectedPort(pgPort) || pgPort < 1024 || pgPort > 65535) throw new Error('PostgreSQL target port is protected or invalid');
  if (artifactRoot.toLowerCase().startsWith(repoRoot.toLowerCase()) || artifactRoot.toLowerCase().startsWith(appRoot.toLowerCase())) throw new Error('Regression artifacts must be outside repository and application trees');
  await canBind(httpPort);
  const lockPath = path.join(appRoot, 'package-lock.json');
  const lockHash = createHash('sha256').update(await readFile(lockPath)).digest('hex');
  if (lockHash !== allowedLock) throw new Error('Application lockfile differs from the explicitly approved hash');
  const buildId = (await readFile(path.join(appRoot, '.next', 'BUILD_ID'), 'utf8')).trim();
  if (!buildId) throw new Error('Application build has no BUILD_ID');
  const versions = Object.fromEntries(await Promise.all(['next','react','react-dom','sharp','@prisma/client'].map(async name => {
    const manifest = JSON.parse(await readFile(path.join(appRoot, 'node_modules', name, 'package.json'), 'utf8'));
    return [name, manifest.version];
  })));
  if (versions.next !== '16.5.1' || versions.react !== '19.3.1' || versions['react-dom'] !== '19.3.1' || versions.sharp !== '0.35.6' || versions['@prisma/client'] !== '5.22.0') throw new Error('Application dependency identity differs from the accepted C3-R3 stack');

  const runSeed = randomBytes(4).toString('hex');
  process.env.CW_C0B_RUN_ID = `g1c-preflight-${runSeed}`;
  process.env.CW_C0B_RESULT_DIR = path.join(artifactRoot, `preflight-${runSeed}`);
  const db = await import('../persistence/prisma.mjs');
  const identity = db.safeConfigIdentity();
  const database = await db.databaseIdentity();
  const migrations = await db.migrationSnapshot();
  const beforeCounts = await db.tableCounts();
  await db.prisma.$disconnect();
  if (Object.values(beforeCounts).some(Number)) throw new Error('Test database is not empty; refusing to create fixtures');
  if (migrations.length !== policy.requiredMigrationCount || migrations.some(x => !x.finished_at || x.rolled_back_at)) throw new Error(`Test database must have exactly ${policy.requiredMigrationCount} successful historical migrations`);
  processSummary.environment = identity;
  processSummary.database = { database: database.database, role: database.role, internalPort: Number(database.port), expectedPublishedPort: identity.databasePort };
  processSummary.migrationCount = migrations.length;
  processSummary.packageVersions = versions;
  processSummary.lockfileSha256 = lockHash;
  processSummary.buildId = buildId;

  const env = { ...process.env, ENABLE_ECE: 'false', GEMINI_API_KEY: '', NEXT_TELEMETRY_DISABLED: '1' };
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(httpPort)], { cwd: appRoot, env, windowsHide: true, stdio: ['ignore','pipe','pipe'] });
  const serverOut = [], serverErr = [];
  server.stdout.on('data', b => serverOut.push(b)); server.stderr.on('data', b => serverErr.push(b));
  let ready = false;
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw new Error(`Next exited before readiness (${server.exitCode})`);
    try { const r = await fetch(new URL('/api/auth/me', baseUrl), { redirect: 'manual', signal: AbortSignal.timeout(1500) }); if (r.status === 401) { ready = true; break; } } catch {}
    await delay(500);
  }
  if (!ready) throw new Error('Application readiness did not return 401 on unauthenticated identity endpoint');
  const smoke = [];
  for (const [route, expected] of [['/',200],['/admin',200],['/api/auth/me',401],['/api/bookings',401]]) {
    const response = await fetch(new URL(route, baseUrl), { redirect: 'manual', signal: AbortSignal.timeout(10000) });
    smoke.push({ route, status: response.status, expected });
    if (response.status !== expected) throw new Error(`HTTP smoke mismatch on ${route}`);
  }

  const runMetas = [];
  for (let i = 1; i <= 2; i++) {
    const runId = `g1c-r${i}-${randomBytes(4).toString('hex')}`;
    const dir = path.join(artifactRoot, runId);
    if (existsSync(dir)) throw new Error(`Refusing to overwrite previous run directory ${runId}`);
    await mkdir(dir, { recursive: true });
    const runEnv = { ...env, CW_C0B_RUN_ID: runId, CW_C0B_RESULT_DIR: dir };
    const outcome = await capture(process.execPath, ['--test','--test-reporter=tap','runner/suite.test.mjs'], { cwd: suiteRoot, env: runEnv });
    const stdoutText = outcome.stdout.toString('utf8'), stderrText = outcome.stderr.toString('utf8');
    await writeFile(path.join(dir,'tap.log'), stdoutText);
    await writeFile(path.join(dir,'runner.stderr.log'), stderrText);
    if (outcome.code !== 0) throw new Error(`${runId}: regression node:test exited ${outcome.code}`);
    const observedFile = path.join(dir, 'observed.json');
    await access(observedFile);
    const meta = { runId, exitCode: outcome.code, observedFile, tapFile: path.join(dir,'tap.log'), environment: 'candidate', nodePath: process.execPath, nodeVersion: process.version, baseUrl: baseUrl.toString(), buildId, lockfileSha256: lockHash, target: { database: identity.databaseName, role: identity.applicationRole, publishedPort: identity.databasePort } };
    await writeFile(path.join(dir,'run-meta.json'), JSON.stringify(meta, null, 2));
    const validated = await loadAndValidate(meta, 'candidate');
    if (validated.cleanup.errors.length || validated.cleanup.skipped.length || Object.values(validated.cleanup.countsAfter).some(Number)) throw new Error(`${runId}: fixtures were not completely cleaned`);
    runMetas.push(meta);
  }

  const reference = JSON.parse(await readFile(path.join(suiteRoot,'references','c3-r3-reference.json'),'utf8'));
  if (reference.schema !== 'clinicwise-regression-reference-v1' || reference.sourceManifestSha256 !== '258c897eefe83eff9757ffdb7f64b452ce7f1ab8f03ca784a66f335c153ffcac' || reference.runs.length !== 2) throw new Error('Sanitized C3-R3 reference identity is invalid');
  const referenceMetas = [];
  for (const ref of reference.runs) {
    const dir = path.join(artifactRoot, `${runSeed}-reference-${ref.label}`); await mkdir(dir, { recursive: false });
    const observedFile = path.join(dir,'observed.json'), tapFile = path.join(dir,'tap.log');
    const run = { ...ref.run, observed: ref.run.observed };
    const final = { runId: ref.run.runId, setupErrorClass: null, cleanup: { errors: [], skipped: [], countsAfter: reference.zeroCounts } };
    await writeFile(observedFile, JSON.stringify([run, final], null, 2)); await writeFile(tapFile, '# pass 1\n# fail 0\n');
    referenceMetas.push({ runId: ref.run.runId, exitCode: 0, observedFile, tapFile, target: ref.target });
  }
  const comparison = await compareCandidateRuns(referenceMetas, runMetas);
  processSummary.smoke = smoke;
  processSummary.runs = runMetas.map(m => ({ runId: m.runId, caseCount: 20, exitCode: m.exitCode }));
  processSummary.comparison = comparison;
  processSummary.finishedAt = new Date().toISOString();
  await writeFile(path.join(artifactRoot, `${runSeed}-summary.json`), JSON.stringify(processSummary, null, 2));
  console.log(JSON.stringify({ processExecPath: process.execPath, processVersion: process.version, buildId, smoke, runs: processSummary.runs, comparison }, null, 2));
  if (!comparison.compatible) process.exitCode = 2;
} catch (error) {
  processSummary.error = error.message;
  processSummary.finishedAt = new Date().toISOString();
  console.error(`regression runner blocked: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (server && server.exitCode === null) {
    server.kill();
    await Promise.race([new Promise(resolve => server.once('exit', resolve)), delay(8000)]);
  }
  if (server) {
    try { await canBind(httpPort); processSummary.applicationPortFree = true; }
    catch { processSummary.applicationPortFree = false; shutdownError = 'HTTP port remains occupied after child exit'; }
    if (shutdownError) { console.error(shutdownError); process.exitCode = 3; }
  }
}
