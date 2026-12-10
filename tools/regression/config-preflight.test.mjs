import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mod = pathToFileURL(path.join(root, 'tools/regression/persistence/prisma.mjs')).href;
const unset = ['CW_REGRESSION_ENV','CW_REGRESSION_APP_ROOT','CW_REGRESSION_BASE_URL','CW_EXPECT_DB_HOST','CW_EXPECT_DB_PORT','CW_EXPECT_DB_NAME','CW_EXPECT_DB_ROLE','CW_EXPECT_SHADOW_NAME','CW_ALLOW_DATABASE_MUTATIONS','CW_C0B_RUN_ID','CW_C0B_RESULT_DIR','ENABLE_ECE','GEMINI_API_KEY','DATABASE_URL','MIGRATE_DATABASE_URL','SHADOW_DATABASE_URL'];
function environment(overrides = {}) {
  const env = { ...process.env };
  for (const key of unset) delete env[key];
  Object.assign(env, {
    CW_REGRESSION_ENV: 'candidate', CW_REGRESSION_APP_ROOT: root, CW_REGRESSION_BASE_URL: 'http://127.0.0.1:19228',
    CW_EXPECT_DB_HOST: '127.0.0.1', CW_EXPECT_DB_PORT: '55918', CW_EXPECT_DB_NAME: 'clinicwise_sec01_g1c_test',
    CW_EXPECT_DB_ROLE: 'cw_g1c_app_test', CW_EXPECT_SHADOW_NAME: 'clinicwise_sec01_g1c_test_shadow',
    CW_ALLOW_DATABASE_MUTATIONS: 'I_ACCEPT_SYNTHETIC_FIXTURES', ENABLE_ECE: 'false', GEMINI_API_KEY: '',
    DATABASE_URL: 'postgresql://cw_g1c_app_test:synthetic-only@127.0.0.1:55918/clinicwise_sec01_g1c_test',
    MIGRATE_DATABASE_URL: 'postgresql://cw_g1c_migrator_test:synthetic-only@127.0.0.1:55918/clinicwise_sec01_g1c_test',
    SHADOW_DATABASE_URL: 'postgresql://cw_g1c_migrator_test:synthetic-only@127.0.0.1:55918/clinicwise_sec01_g1c_test_shadow',
    CW_C0B_RUN_ID: 'g1c-config-abcdef01', CW_C0B_RESULT_DIR: path.join(os.tmpdir(), 'clinicwise-config-control'),
  }, overrides);
  return env;
}
function invoke(env) { return spawnSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(mod)})`], { cwd: root, env, encoding: 'utf8', windowsHide: true }); }

test('regression configuration rejects missing settings before Prisma initialization', () => {
  const env = environment(); delete env.CW_REGRESSION_ENV;
  const r = invoke(env); assert.notEqual(r.status, 0); assert.match(r.stderr, /Required regression setting is absent/);
});
test('regression configuration rejects non-loopback database hosts', () => {
  const r = invoke(environment({ DATABASE_URL: 'postgresql://cw_g1c_app_test:synthetic-only@db.example:55918/clinicwise_sec01_g1c_test' }));
  assert.notEqual(r.status, 0); assert.match(r.stderr, /must use PostgreSQL on 127\.0\.0\.1/);
});
test('regression configuration rejects CRLF-contaminated database URLs', () => {
  const r = invoke(environment({ DATABASE_URL: 'postgresql://cw_g1c_app_test:synthetic-only@127.0.0.1:55918/clinicwise_sec01_g1c_test\r\nMIGRATE_DATABASE_URL=wrong' }));
  assert.notEqual(r.status, 0); assert.match(r.stderr, /contains whitespace or control characters/);
});
test('regression configuration rejects protected PostgreSQL ports', () => {
  const r = invoke(environment({ DATABASE_URL: 'postgresql://cw_g1c_app_test:synthetic-only@127.0.0.1:55623/clinicwise_sec01_g1c_test' }));
  assert.notEqual(r.status, 0); assert.match(r.stderr, /protected port/);
});
test('regression configuration rejects protected HTTP ports', () => {
  const r = invoke(environment({ CW_REGRESSION_BASE_URL: 'http://127.0.0.1:9002' }));
  assert.notEqual(r.status, 0); assert.match(r.stderr, /new loopback port/);
});
test('regression configuration rejects production or recovery database names', () => {
  const r = invoke(environment({ CW_EXPECT_DB_NAME: 'clinicwise_recovery', DATABASE_URL: 'postgresql://cw_g1c_app_test:synthetic-only@127.0.0.1:55918/clinicwise_recovery' }));
  assert.notEqual(r.status, 0); assert.match(r.stderr, /exclusive G1-C namespace/);
});
test('regression configuration requires explicit mutation opt-in', () => {
  const r = invoke(environment({ CW_ALLOW_DATABASE_MUTATIONS: 'not-approved' }));
  assert.notEqual(r.status, 0); assert.match(r.stderr, /synthetic-fixture opt-in/);
});
test('regression configuration rejects any non-empty Gemini key', () => {
  const r = invoke(environment({ GEMINI_API_KEY: 'synthetic-not-a-key' }));
  assert.notEqual(r.status, 0); assert.match(r.stderr, /Gemini key must be unset or empty/);
});
