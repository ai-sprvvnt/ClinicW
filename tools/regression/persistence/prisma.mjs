import path from 'node:path';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const policy = JSON.parse(await readFile(path.join(root, 'config', 'policy.json'), 'utf8'));
const protectedPorts = new Set(policy.protectedPorts.map(Number));
function required(name) {
  const value = process.env[name];
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Required regression setting is absent: ${name}`);
  return value;
}
function parseUrl(name) {
  const raw = required(name);
  if (raw !== raw.trim() || /[\u0000-\u0020\u007f]/.test(raw)) throw new Error(`${name} contains whitespace or control characters`);
  let url;
  try { url = new URL(raw); } catch { throw new Error(`${name} is not a valid URL`); }
  if (url.protocol !== 'postgresql:' || url.hostname !== '127.0.0.1') throw new Error(`${name} must use PostgreSQL on 127.0.0.1`);
  if (protectedPorts.has(Number(url.port))) throw new Error(`${name} uses a protected port`);
  return { url, username: decodeURIComponent(url.username), database: decodeURIComponent(url.pathname.slice(1).split('?')[0]) };
}

export const environmentNameResolved = required('CW_REGRESSION_ENV');
if (environmentNameResolved !== 'candidate') throw new Error('Only an explicitly designated isolated candidate environment is supported by this version');
if (required('CW_ALLOW_DATABASE_MUTATIONS') !== 'I_ACCEPT_SYNTHETIC_FIXTURES') throw new Error('Explicit synthetic-fixture opt-in is required');
if (required('ENABLE_ECE') !== 'false') throw new Error('ECE must remain disabled');
// Windows removes environment variables assigned an empty value. Treat absence as empty;
// any non-empty value remains a hard failure so the runner cannot reach Gemini.
if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== '') throw new Error('Gemini key must be unset or empty');
export const appRoot = path.resolve(required('CW_REGRESSION_APP_ROOT'));
const baseUrl = new URL(required('CW_REGRESSION_BASE_URL'));
if (baseUrl.protocol !== 'http:' || baseUrl.hostname !== policy.requiredHttpHost || !baseUrl.port || protectedPorts.has(Number(baseUrl.port))) throw new Error('HTTP target must use a new loopback port');

const expectedHost = required('CW_EXPECT_DB_HOST');
const expectedPort = Number(required('CW_EXPECT_DB_PORT'));
const expectedName = required('CW_EXPECT_DB_NAME');
const expectedRole = required('CW_EXPECT_DB_ROLE');
const expectedShadowName = required('CW_EXPECT_SHADOW_NAME');
if (expectedHost !== policy.requiredDatabaseHost || !Number.isInteger(expectedPort) || expectedPort < 1024 || expectedPort > 65535 || protectedPorts.has(expectedPort)) throw new Error('Expected PostgreSQL target is not an approved isolated loopback port');
if (!new RegExp(`^${policy.requiredDatabaseNamespace}[a-z0-9_]+$`).test(expectedName) || !new RegExp(`^${policy.requiredDatabaseNamespace}[a-z0-9_]+_shadow$`).test(expectedShadowName) || /recovery|prod|baseline|candidate/i.test(`${expectedName} ${expectedShadowName}`)) throw new Error('Database names do not identify the exclusive G1-C namespace');
if (!new RegExp(`^${policy.requiredApplicationRoleNamespace}[a-z0-9_]+$`).test(expectedRole)) throw new Error('Application role does not identify the exclusive G1-C namespace');

const dbConfig = parseUrl('DATABASE_URL');
const migrateConfig = parseUrl('MIGRATE_DATABASE_URL');
const shadowConfig = parseUrl('SHADOW_DATABASE_URL');
for (const [name, cfg] of [['DATABASE_URL', dbConfig], ['MIGRATE_DATABASE_URL', migrateConfig], ['SHADOW_DATABASE_URL', shadowConfig]]) {
  if (cfg.url.hostname !== expectedHost || Number(cfg.url.port) !== expectedPort) throw new Error(`${name} target does not match the explicitly approved test server`);
}
if (dbConfig.database !== expectedName || dbConfig.username !== expectedRole) throw new Error('DATABASE_URL identity differs from the approved test database/role');
if (migrateConfig.database !== expectedName || migrateConfig.username === expectedRole) throw new Error('Migrator URL must use the same test database and a separate role');
if (shadowConfig.database !== expectedShadowName) throw new Error('SHADOW_DATABASE_URL must use the exclusive shadow database');
const runId = required('CW_C0B_RUN_ID');
if (!/^g1c-[a-z0-9-]+-[a-f0-9]{8}$/.test(runId)) throw new Error('Run ID must be unique and use the g1c-<label>-<8 hex> form');
export const resultDirectory = path.resolve(required('CW_C0B_RESULT_DIR'));
if (resultDirectory.toLowerCase().startsWith(root.toLowerCase()) || resultDirectory.toLowerCase().startsWith(appRoot.toLowerCase())) throw new Error('Result directory must remain outside both source and application trees');

export const environment = {
  kind: 'candidate',
  baseUrl: baseUrl.toString().replace(/\/$/, ''),
  applicationRoot: appRoot,
  database: { expectedHost, expectedPort, expectedName, expectedRole, expectedShadowName },
  features: { eceEnabled: false, geminiKeyEmpty: true, browserAutomation: false, genkitPresent: false },
};
const requireApp = createRequire(path.join(appRoot, 'package.json'));
export const bcrypt = requireApp('bcryptjs');
const { PrismaClient } = requireApp('@prisma/client');
export const prisma = new PrismaClient();

export function safeConfigIdentity() {
  return { environment: environmentNameResolved, kind: environment.kind, baseUrl: environment.baseUrl, applicationRoot: appRoot, databaseHost: dbConfig.url.hostname, databasePort: Number(dbConfig.url.port), databaseName: dbConfig.database, applicationRole: dbConfig.username, migratorRole: migrateConfig.username, shadowDatabase: shadowConfig.database, eceEnabled: false, geminiKeyEmpty: true };
}

export async function databaseIdentity() {
  const rows = await prisma.$queryRaw`SELECT current_database() AS database, current_user AS role, inet_server_addr()::text AS address, inet_server_port() AS port`;
  const row = rows[0];
  if (row.database !== expectedName || row.role !== expectedRole || Number(row.port) !== 5432) throw new Error('Connected PostgreSQL identity differs from the approved G1-C test target');
  return row;
}

export async function tableCounts() {
  const values = {
    users: prisma.user.count(), doctors: prisma.doctor.count(), rooms: prisma.room.count(), bookings: prisma.booking.count(), sessions: prisma.session.count(),
    establishments: prisma.establishment.count(), patients: prisma.patient.count(), medicalRecords: prisma.medicalRecord.count(), clinicalDocuments: prisma.clinicalDocument.count(), auditEvents: prisma.auditEvent.count(), roles: prisma.role.count(), userRoles: prisma.userRole.count(),
    catTipoEstablecimiento: prisma.catTipoEstablecimiento.count(), catTipoDocumento: prisma.catTipoDocumento.count(), catEstatusDocumento: prisma.catEstatusDocumento.count(), catSexo: prisma.catSexo.count(), catEntidadFederativa: prisma.catEntidadFederativa.count(), catMunicipio: prisma.catMunicipio.count(), catLocalidad: prisma.catLocalidad.count(), catNacionalidad: prisma.catNacionalidad.count(),
  };
  return Object.fromEntries(await Promise.all(Object.entries(values).map(async ([key, query]) => [key, await query])));
}

export async function migrationSnapshot() {
  return prisma.$queryRaw`SELECT migration_name, finished_at, rolled_back_at FROM "_prisma_migrations" ORDER BY migration_name`;
}

export async function patientNullabilitySnapshot() {
  return prisma.$queryRaw`SELECT column_name, is_nullable FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'Patient' AND column_name IN ('sexo','edonac','edoResidencia','munResidencia','locResidencia','nacionalidad') ORDER BY column_name`;
}
