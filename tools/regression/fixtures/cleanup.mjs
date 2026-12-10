import { prisma } from '../persistence/prisma.mjs';
import { fixtureJournal, credentials, persistJournal, markDeleted } from './factory.mjs';
import { request } from '../cases/http.mjs';
import { tableCounts } from '../persistence/prisma.mjs';

export async function cleanupOwnFixtures() {
  const errors = [];
  const skipped = [];
  const deleted = [];
  const ownUserIds = new Set(fixtureJournal.users.map((x) => x.id));
  const ownRoomIds = new Set(fixtureJournal.rooms.map((x) => x.id));
  const root = credentials.get('root');

  for (const item of fixtureJournal.bookings) {
    try {
      const row = await prisma.booking.findUnique({ where: { id: item.id } });
      if (!row) continue;
      if (!ownRoomIds.has(row.roomId) || row.roomId !== item.roomId || row.doctorId !== item.doctorId || row.dateKey !== item.dateKey || !ownUserIds.has(row.createdBy)) {
        skipped.push({ kind: 'booking', id: item.id, reason: 'ownership or fields differ from the run journal' });
        continue;
      }
      await prisma.booking.delete({ where: { id: item.id } });
      deleted.push({ kind: 'booking', id: item.id });
      await markDeleted('booking', item.id);
    } catch (error) { errors.push({ kind: 'booking', id: item.id, errorClass: error?.constructor?.name || 'Error' }); }
  }

  for (const item of fixtureJournal.catalogRows) {
    try {
      const row = await prisma.catTipoEstablecimiento.findUnique({ where: { clave: item.clave } });
      if (!row) continue;
      if (row.clave !== item.clave || row.nombre !== item.nombre || await prisma.establishment.count() !== 0) {
        skipped.push({ kind: 'ece-catalog', id: item.id, reason: 'catalog row differs or has establishment references' });
        continue;
      }
      await prisma.catTipoEstablecimiento.delete({ where: { clave: item.clave } });
      deleted.push({ kind: 'ece-catalog', id: item.id });
      await markDeleted('ece-catalog', item.id);
    } catch (error) { errors.push({ kind: 'ece-catalog', id: item.id, errorClass: error?.constructor?.name || 'Error' }); }
  }

  if (root?.cookie) {
    for (const item of fixtureJournal.doctors) {
      try {
        const doctor = await prisma.doctor.findUnique({ where: { id: item.doctorId } });
        if (!doctor) continue;
        if (doctor.userId !== item.userId || !ownUserIds.has(doctor.userId)) {
          skipped.push({ kind: 'doctor', id: item.doctorId, reason: 'doctor/user ownership differs from journal' });
          continue;
        }
        const response = await request('DELETE', '/api/doctors', { body: { id: item.doctorId }, cookie: root.cookie });
        if (response.status !== 200) {
          skipped.push({ kind: 'doctor', id: item.doctorId, reason: `API cleanup returned HTTP ${response.status}` });
          continue;
        }
        deleted.push({ kind: 'doctor', id: item.doctorId });
        await markDeleted('doctor', item.doctorId);
      } catch (error) { errors.push({ kind: 'doctor', id: item.doctorId, errorClass: error?.constructor?.name || 'Error' }); }
    }

    for (const item of fixtureJournal.rooms) {
      try {
        const room = await prisma.room.findUnique({ where: { id: item.id } });
        if (!room) continue;
        if (room.name !== item.name) {
          skipped.push({ kind: 'room', id: item.id, reason: 'room name differs from journal' });
          continue;
        }
        const unknownBookings = await prisma.booking.findMany({ where: { roomId: item.id }, select: { id: true } });
        if (unknownBookings.length) {
          skipped.push({ kind: 'room', id: item.id, reason: 'room still has booking references' });
          continue;
        }
        const response = await request('DELETE', '/api/rooms', { body: { id: item.id }, cookie: root.cookie });
        if (response.status !== 200) {
          skipped.push({ kind: 'room', id: item.id, reason: `API cleanup returned HTTP ${response.status}` });
          continue;
        }
        deleted.push({ kind: 'room', id: item.id });
        await markDeleted('room', item.id);
      } catch (error) { errors.push({ kind: 'room', id: item.id, errorClass: error?.constructor?.name || 'Error' }); }
    }
  }

  for (const id of ownUserIds) {
    try {
      await prisma.session.deleteMany({ where: { userId: id } });
      const user = await prisma.user.findUnique({ where: { id }, include: { doctor: true } });
      if (!user) continue;
      if (user.email !== fixtureJournal.users.find((x) => x.id === id)?.email || user.doctor) {
        skipped.push({ kind: 'root-user', id, reason: 'user does not match fixture journal or still has a doctor relation' });
        continue;
      }
      await prisma.user.delete({ where: { id } });
      deleted.push({ kind: 'user', id });
      await markDeleted('user', id);
    } catch (error) { errors.push({ kind: 'user', id, errorClass: error?.constructor?.name || 'Error' }); }
  }
  await persistJournal();
  return { errors, skipped, deleted, countsAfter: await tableCounts() };
}
