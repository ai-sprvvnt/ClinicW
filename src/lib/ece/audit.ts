import { prisma } from '@/lib/db';

type AuditPayload = {
  userId: string;
  accion: string;
  patientId?: string | null;
  medicalRecordId?: string | null;
  documentId?: string | null;
  detalle?: Record<string, any> | null;
  ipOrigen?: string | null;
  userAgent?: string | null;
};

type AuditClient = {
  auditEvent: {
    create: typeof prisma.auditEvent.create;
  };
};

export async function logAuditEvent(payload: AuditPayload, client: AuditClient = prisma) {
  await client.auditEvent.create({
    data: {
      userId: payload.userId,
      patientId: payload.patientId ?? null,
      medicalRecordId: payload.medicalRecordId ?? null,
      documentId: payload.documentId ?? null,
      accion: payload.accion,
      detalle: payload.detalle ?? undefined,
      ipOrigen: payload.ipOrigen ?? null,
      userAgent: payload.userAgent ?? null,
    },
  });
}
