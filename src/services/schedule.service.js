import 'server-only';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import { AppError } from '@/lib/api';
import { ACTIVE_STATUSES } from '@/lib/constants';
import { strToTime, timeToStr, toDateOnly, todayStr } from '@/lib/dates';
const shape = (s) => ({
  id: s.id,
  doctorId: s.doctorId,
  doctorName: s.doctor.fullName,
  doctorActive: s.doctor.isActive,
  specialty: s.doctor.specialty.name,
  dayOfWeek: s.dayOfWeek,
  startTime: timeToStr(s.startTime),
  endTime: timeToStr(s.endTime),
  quota: s.quota,
  isActive: s.isActive,
});
export async function listSchedules(s, f) {
  const rows = await db.schedule.findMany({
    where: {
      ...(s.role === 'DOKTER' ? { doctorId: s.doctorId ?? '' } : f.doctorId ? { doctorId: f.doctorId } : {}),
      ...(f.dayOfWeek !== undefined ? { dayOfWeek: f.dayOfWeek } : {}),
      ...(s.role === 'ADMIN' && f.includeInactive ? {} : { isActive: true, doctor: { isActive: true } }),
    },
    include: { doctor: { include: { specialty: true } } },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
  });
  return rows.map(shape);
}
async function assertNoConflict(doctorId, day, start, end, ignoreId) {
  const others = await db.schedule.findMany({
    where: { doctorId, dayOfWeek: day, isActive: true, ...(ignoreId ? { id: { not: ignoreId } } : {}) },
  });
  const hit = others.find((o) => start < timeToStr(o.endTime) && end > timeToStr(o.startTime));
  if (hit) {
    throw new AppError(
      409,
      'SCHEDULE_CONFLICT',
      `Jadwal bentrok dengan jadwal lain dokter ini (${timeToStr(hit.startTime)}–${timeToStr(hit.endTime)}).`,
    );
  }
}
async function activeTicketCount(scheduleId) {
  return db.queueTicket.count({
    where: { scheduleId, queueDate: { gte: toDateOnly(todayStr()) }, status: { in: ACTIVE_STATUSES } },
  });
}
export async function createSchedule(i, s, ip) {
  const doc = await db.doctor.findUnique({ where: { id: i.doctorId } });
  if (!doc || !doc.isActive)
    throw new AppError(400, 'VALIDATION_ERROR', 'Dokter tidak ditemukan atau tidak aktif.', {
      fields: { doctorId: 'Pilih dokter aktif' },
    });
  await assertNoConflict(i.doctorId, i.dayOfWeek, i.startTime, i.endTime);
  const r = await db.schedule.create({
    data: {
      doctorId: i.doctorId,
      dayOfWeek: i.dayOfWeek,
      startTime: strToTime(i.startTime),
      endTime: strToTime(i.endTime),
      quota: i.quota,
    },
  });
  await audit({ userId: s.userId, action: 'CREATE_SCHEDULE', entity: 'schedules', entityId: r.id, ip });
  return { id: r.id };
}
export async function updateSchedule(id, i, s, ip) {
  const cur = await db.schedule.findUnique({ where: { id } });
  if (!cur) throw new AppError(404, 'NOT_FOUND', 'Jadwal tidak ditemukan.');
  const next = {
    dayOfWeek: i.dayOfWeek ?? cur.dayOfWeek,
    startTime: i.startTime ?? timeToStr(cur.startTime),
    endTime: i.endTime ?? timeToStr(cur.endTime),
    quota: i.quota ?? cur.quota,
    isActive: i.isActive ?? cur.isActive,
  };
  if (next.endTime <= next.startTime) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Jam selesai harus setelah jam mulai.', {
      fields: { endTime: 'Jam selesai harus setelah jam mulai' },
    });
  }
  const structural =
    next.dayOfWeek !== cur.dayOfWeek ||
    next.startTime !== timeToStr(cur.startTime) ||
    next.endTime !== timeToStr(cur.endTime) ||
    (cur.isActive && !next.isActive);
  const active = await activeTicketCount(id);
  // FR-JDW-04: tolak bila ada antrean mendatang yang terdampak
  if (active > 0 && structural) {
    throw new AppError(
      409,
      'HAS_ACTIVE_QUEUE',
      `Jadwal tidak dapat diubah/dinonaktifkan: masih ada ${active} antrean aktif.`,
    );
  }
  if (next.quota < cur.quota) {
    const used = await db.queueTicket.count({
      where: { scheduleId: id, queueDate: { gte: toDateOnly(todayStr()) }, status: { not: 'DIBATALKAN' } },
    });
    if (next.quota < used)
      throw new AppError(
        409,
        'QUOTA_BELOW_USED',
        `Kuota tidak boleh di bawah jumlah antrean hari ini (${used}).`,
      );
  }
  if (next.isActive) await assertNoConflict(cur.doctorId, next.dayOfWeek, next.startTime, next.endTime, id);
  await db.schedule.update({
    where: { id },
    data: {
      dayOfWeek: next.dayOfWeek,
      startTime: strToTime(next.startTime),
      endTime: strToTime(next.endTime),
      quota: next.quota,
      isActive: next.isActive,
    },
  });
  await audit({
    userId: s.userId,
    action: 'UPDATE_SCHEDULE',
    entity: 'schedules',
    entityId: id,
    detail: i.isActive !== undefined ? `aktif=${i.isActive}` : undefined,
    ip,
  });
  return { id };
}
