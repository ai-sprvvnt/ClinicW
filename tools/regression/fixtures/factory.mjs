import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { appRoot, bcrypt, environment } from '../persistence/prisma.mjs';
import { prisma } from '../persistence/prisma.mjs';
import { request } from '../cases/http.mjs';

export const runId = process.env.CW_C0B_RUN_ID || `c0b-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}-${randomBytes(4).toString('hex')}`;
export const resultDirectory = path.resolve(process.env.CW_C0B_RESULT_DIR || path.join(import.meta.dirname, '..', 'results', runId));
export const credentials = new Map();
export const fixtureJournal = { runId, environment: environment.kind, createdAt: new Date().toISOString(), users: [], doctors: [], rooms: [], bookings: [], catalogRows: [], sessions: [], deleted: [] };
let counter = 0;

function generatedPassword() {
  let value;
  do { value = randomBytes(36).toString('base64url'); } while (!/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/\d/.test(value));
  return value;
}
export function newEmail(label) { return `cw-c0b-${runId}-${label}@clinicwise.test`.toLowerCase(); }
export function testIp() { counter += 1; return `198.51.100.${10 + (counter % 200)}`; }
export async function persistJournal() {
  await mkdir(resultDirectory, { recursive: true });
  await writeFile(path.join(resultDirectory, 'fixture-journal.json'), JSON.stringify(fixtureJournal, null, 2), { mode: 0o600 });
}

export async function bootstrapAdmin() {
  const email = newEmail('root');
  const password = generatedPassword();
  const hash = await bcrypt.hash(password, await bcrypt.genSalt(10));
  const user = await prisma.user.create({ data: { email, passwordHash: hash, role: 'ADMIN', isSuperAdmin: true, canManageAdmins: true } });
  credentials.set('root', { userId: user.id, email, password, role: 'ADMIN', isSuperAdmin: true, cookie: null });
  fixtureJournal.users.push({ label: 'root-admin', id: user.id, email, role: user.role, creation: 'Prisma fixture using ClinicWise bcryptjs hash; authentication tested through POST /api/auth/login' });
  await persistJournal();
  return credentials.get('root');
}

export async function createStaff(label, staffType, { isAdmin = false } = {}) {
  const email = newEmail(label);
  const password = generatedPassword();
  const suffix = runId.replace(/[^a-z0-9]/g, '').slice(-10);
  const body = {
    email, displayName: `CW C0B ${label} ${suffix}`, specialty: 'Prueba sintética', password,
    avatarUrl: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%221%22 height=%221%22/%3E',
    staffType, isAdmin,
  };
  if (staffType === 'Profesional') body.license = `C0B-${suffix}-${label}`;
  const root = credentials.get('root');
  const response = await request('POST', '/api/doctors', { body, cookie: root.cookie, ip: testIp() });
  if (response.status !== 200 || !response.json?.doctor?.id) throw new Error(`Fixture creation API failed (${label}): HTTP ${response.status}`);
  const doctor = await prisma.doctor.findUnique({ where: { id: response.json.doctor.id }, include: { user: true } });
  if (!doctor || doctor.user.email !== email) throw new Error(`Fixture ownership could not be demonstrated (${label})`);
  const record = { label, doctorId: doctor.id, userId: doctor.userId, email, role: doctor.user.role, staffType };
  fixtureJournal.doctors.push(record);
  fixtureJournal.users.push({ label, id: doctor.userId, email, role: doctor.user.role, doctorId: doctor.id });
  credentials.set(label, { userId: doctor.userId, doctorId: doctor.id, email, password, role: doctor.user.role, cookie: null });
  await persistJournal();
  return record;
}

export async function createRoom(label, cookie) {
  const suffix = runId.replace(/[^a-z0-9]/g, '').slice(-10);
  const name = `CW C0B ${label} ${suffix}`;
  const response = await request('POST', '/api/rooms', { body: { name, roomType: 'Consultorio de prueba' }, cookie, ip: testIp() });
  if (response.status !== 200 || !response.json?.room?.id) throw new Error(`Room fixture creation failed (${label}): HTTP ${response.status}`);
  const record = { label, id: response.json.room.id, name, roomType: response.json.room.roomType };
  fixtureJournal.rooms.push(record);
  await persistJournal();
  return record;
}

export function recordBooking(label, booking) {
  const item = { label, id: booking.id, roomId: booking.roomId, doctorId: booking.doctorId, dateKey: booking.dateKey, startAt: booking.startAt, endAt: booking.endAt, startMin: booking.startMin, endMin: booking.endMin, status: booking.status, createdBy: booking.createdBy ?? null };
  if (!fixtureJournal.bookings.some((x) => x.id === booking.id)) fixtureJournal.bookings.push(item);
  return persistJournal();
}
export function recordCatalogRows(rows) { fixtureJournal.catalogRows.push(...rows.map((x) => ({ id: x.clave, clave: x.clave, nombre: x.nombre }))); return persistJournal(); }
export function addSession(userId, sessionId) { if (!fixtureJournal.sessions.some((x) => x.id === sessionId)) fixtureJournal.sessions.push({ userId, id: sessionId }); return persistJournal(); }
export function markDeleted(kind, id) { fixtureJournal.deleted.push({ kind, id, at: new Date().toISOString() }); return persistJournal(); }
export function testDateKey(offset = 35) { const d = new Date(); d.setDate(d.getDate() + offset); return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }
export function atMinute(dateKey, minute) { const h = String(Math.floor(minute / 60)).padStart(2, '0'); const m = String(minute % 60).padStart(2, '0'); return new Date(`${dateKey}T${h}:${m}:00-06:00`).toISOString(); }
