import 'server-only';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import { AppError, denyAccess } from '@/lib/api';
import { ACTIVE_STATUSES, QUEUE_STATUS_LABEL } from '@/lib/constants';
import {
  ageFromBirth,
  dayOfWeekOf,
  hmToMinutes,
  minutesNow,
  timeToStr,
  toDateOnly,
  todayStr,
} from '@/lib/dates';
import { canTransition, nextAfterSkip, pickNext } from '@/lib/queue-state';
/* ------------------------------------------------------------------ */
/* Papan antrean (GET /api/queues)                                     */
/* ------------------------------------------------------------------ */
export async function getBoards(s, dateStr = todayStr(), scheduleId) {
  const date = toDateOnly(dateStr);
  const isToday = dateStr === todayStr();
  const schedules = await db.schedule.findMany({
    where: {
      dayOfWeek: dayOfWeekOf(dateStr),
      isActive: true,
      doctor: { isActive: true },
      ...(s.role === 'DOKTER' ? { doctorId: s.doctorId ?? '' } : {}),
      ...(scheduleId ? { id: scheduleId } : {}),
    },
    include: { doctor: { include: { specialty: true } } },
    orderBy: [{ startTime: 'asc' }, { doctor: { fullName: 'asc' } }],
  });
  const tickets = await db.queueTicket.findMany({
    where: { queueDate: date, scheduleId: { in: schedules.map((x) => x.id) } },
    include: { visit: { include: { patient: true } } },
    orderBy: { queueNumber: 'asc' },
  });
  const nowMin = minutesNow();
  return {
    date: dateStr,
    isToday,
    boards: schedules.map((sc) => {
      const mine = tickets.filter((t) => t.scheduleId === sc.id);
      const used = mine.filter((t) => t.status !== 'DIBATALKAN').length;
      const end = timeToStr(sc.endTime);
      const items = mine.map((t) => ({
        id: t.id,
        number: t.queueNumber,
        status: t.status,
        skippedCount: t.skippedCount,
        calledAt: t.calledAt,
        visitId: t.visit?.id ?? null,
        chiefComplaint: t.visit?.chiefComplaint ?? null,
        patient: t.visit
          ? {
              id: t.visit.patient.id,
              name: t.visit.patient.fullName,
              medicalRecordNo: t.visit.patient.medicalRecordNo,
              age: ageFromBirth(t.visit.patient.birthDate),
              gender: t.visit.patient.gender,
            }
          : null,
      }));
      const current =
        items.find((t) => t.status === 'SEDANG_DIPERIKSA') ??
        items.find((t) => t.status === 'DIPANGGIL') ??
        null;
      return {
        scheduleId: sc.id,
        doctor: { id: sc.doctor.id, fullName: sc.doctor.fullName, specialty: sc.doctor.specialty.name },
        startTime: timeToStr(sc.startTime),
        endTime: end,
        quota: sc.quota,
        used,
        remaining: Math.max(0, sc.quota - used),
        isOpen: isToday && nowMin < hmToMinutes(end),
        waiting: items.filter((t) => t.status === 'MENUNGGU' || t.status === 'DILEWATI').length,
        current,
        tickets: items,
      };
    }),
  };
}
/* ------------------------------------------------------------------ */
/* Membuat kunjungan + tiket (FR-ANT-01..03, NFR-REL-01/02)            */
/* ------------------------------------------------------------------ */
async function lockSchedule(tx, scheduleId) {
  const rows =
    await tx.$queryRaw`SELECT s.id, s.doctor_id, s.day_of_week, to_char(s.end_time, 'HH24:MI') AS end_hm, s.quota, s.is_active,
           d.is_active AS doctor_active, d.full_name AS doctor_name
      FROM schedules s JOIN doctors d ON d.id = s.doctor_id
     WHERE s.id = ${scheduleId}::uuid
       FOR UPDATE OF s`;
  return rows[0] ?? null;
}
export async function createTicket(input, s, ip) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const result = await db.$transaction(async (tx) => {
        // Kunci baris jadwal: permintaan paralel untuk dokter yang sama diproses bergantian
        const sc = await lockSchedule(tx, input.scheduleId);
        if (!sc) throw new AppError(404, 'NOT_FOUND', 'Jadwal tidak ditemukan.');
        const today = todayStr();
        if (!sc.is_active || !sc.doctor_active || sc.day_of_week !== dayOfWeekOf(today)) {
          throw new AppError(409, 'DOCTOR_NOT_PRACTICING', `${sc.doctor_name} tidak praktik hari ini.`);
        }
        if (minutesNow() >= hmToMinutes(sc.end_hm)) {
          throw new AppError(409, 'SCHEDULE_PASSED', `Jam praktik ${sc.doctor_name} hari ini sudah lewat.`);
        }
        const patient = await tx.patient.findUnique({ where: { id: input.patientId }, select: { id: true } });
        if (!patient) throw new AppError(404, 'NOT_FOUND', 'Pasien tidak ditemukan.');
        const queueDate = toDateOnly(today);
        const [used, agg, dup] = await Promise.all([
          tx.queueTicket.count({ where: { scheduleId: sc.id, queueDate, status: { not: 'DIBATALKAN' } } }),
          tx.queueTicket.aggregate({ where: { scheduleId: sc.id, queueDate }, _max: { queueNumber: true } }),
          // BR-04: satu pasien satu tiket aktif per dokter per hari
          tx.queueTicket.count({
            where: {
              queueDate,
              status: { in: ACTIVE_STATUSES },
              schedule: { doctorId: sc.doctor_id },
              visit: { patientId: input.patientId },
            },
          }),
        ]);
        if (used >= sc.quota) {
          throw new AppError(409, 'QUOTA_FULL', 'Kuota dokter hari ini sudah penuh.', { remaining: 0 });
        }
        if (dup > 0) {
          throw new AppError(
            409,
            'DUPLICATE_ACTIVE_TICKET',
            'Pasien ini sudah punya antrean aktif pada dokter yang sama hari ini.',
          );
        }
        // BR-02: nomor = terbesar + 1 (nomor yang dibatalkan tidak dipakai ulang)
        const number = (agg._max.queueNumber ?? 0) + 1;
        const ticket = await tx.queueTicket.create({
          data: {
            scheduleId: sc.id,
            queueDate,
            queueNumber: number,
            visit: {
              create: {
                patientId: input.patientId,
                registeredBy: s.userId,
                chiefComplaint: input.chiefComplaint,
              },
            },
          },
          include: { visit: { include: { patient: true } } },
        });
        return { ticket, sc, remaining: sc.quota - used - 1 };
      });
      await audit({
        userId: s.userId,
        action: 'CREATE_QUEUE',
        entity: 'queue_tickets',
        entityId: result.ticket.id,
        detail: `No. ${result.ticket.queueNumber}`,
        ip,
      });
      const p = result.ticket.visit.patient;
      return {
        id: result.ticket.id,
        number: result.ticket.queueNumber,
        status: result.ticket.status,
        date: todayStr(),
        remaining: result.remaining,
        doctorName: result.sc.doctor_name,
        patient: { name: p.fullName, medicalRecordNo: p.medicalRecordNo },
      };
    } catch (e) {
      // Pengaman kedua (UNIQUE): ulangi otomatis bila tabrakan nomor (NFR-REL-01)
      const clash = e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
      const serial = e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2034';
      if ((clash || serial) && attempt < 3) continue;
      if (clash || serial) throw new AppError(409, 'QUEUE_BUSY', 'Sistem sedang sibuk. Silakan coba lagi.');
      throw e;
    }
  }
  throw new AppError(409, 'QUEUE_BUSY', 'Sistem sedang sibuk. Silakan coba lagi.');
}
/* ------------------------------------------------------------------ */
/* Pemanggilan & perubahan status (FR-ANT-04..06)                      */
/* ------------------------------------------------------------------ */
async function assertCanOperate(s, doctorId, ip, entity, id) {
  if (s.role === 'DOKTER' && s.doctorId !== doctorId) await denyAccess(s, ip, entity, id);
  if (s.role === 'ADMIN') await denyAccess(s, ip, entity, id);
}
export async function callNext(s, scheduleIdIn, ip) {
  let scheduleId = scheduleIdIn;
  if (!scheduleId && s.role === 'DOKTER') {
    // Dokter tanpa scheduleId: pakai jadwal miliknya yang sedang berjalan hari ini
    const sc = await db.schedule.findMany({
      where: { doctorId: s.doctorId ?? '', dayOfWeek: dayOfWeekOf(todayStr()), isActive: true },
      orderBy: { startTime: 'asc' },
    });
    const now = minutesNow();
    const cur = sc.find((x) => now < hmToMinutes(timeToStr(x.endTime))) ?? sc[0];
    scheduleId = cur?.id;
  }
  if (!scheduleId) throw new AppError(400, 'VALIDATION_ERROR', 'Pilih dokter/jadwal yang akan dipanggil.');
  const res = await db.$transaction(async (tx) => {
    const sc = await lockSchedule(tx, scheduleId);
    if (!sc) throw new AppError(404, 'NOT_FOUND', 'Jadwal tidak ditemukan.');
    await assertCanOperate(s, sc.doctor_id, ip, 'schedules', sc.id);
    const date = toDateOnly(todayStr());
    // BR-06: satu dokter hanya boleh memeriksa satu pasien pada satu waktu
    const busy = await tx.queueTicket.findFirst({
      where: {
        queueDate: date,
        schedule: { doctorId: sc.doctor_id },
        status: { in: ['SEDANG_DIPERIKSA', 'DIPANGGIL'] },
      },
    });
    if (busy) {
      throw new AppError(
        409,
        'DOCTOR_BUSY',
        busy.status === 'SEDANG_DIPERIKSA'
          ? 'Dokter sedang memeriksa pasien. Selesaikan pemeriksaan terlebih dahulu.'
          : `Antrean nomor ${busy.queueNumber} masih dipanggil. Tandai hadir atau lewati dahulu.`,
      );
    }
    const candidates = await tx.queueTicket.findMany({
      where: { scheduleId: sc.id, queueDate: date, status: { in: ['MENUNGGU', 'DILEWATI'] } },
    });
    const next = pickNext(candidates.map((c) => ({ ...c, status: c.status })));
    if (!next) throw new AppError(404, 'QUEUE_EMPTY', 'Tidak ada pasien yang menunggu.');
    const t = await tx.queueTicket.update({
      where: { id: next.id },
      data: { status: 'DIPANGGIL', calledAt: new Date() },
      include: { visit: { include: { patient: true } } },
    });
    return { t, doctorName: sc.doctor_name };
  });
  await audit({
    userId: s.userId,
    action: 'CALL_QUEUE',
    entity: 'queue_tickets',
    entityId: res.t.id,
    detail: `No. ${res.t.queueNumber} -> DIPANGGIL`,
    ip,
  });
  return {
    id: res.t.id,
    number: res.t.queueNumber,
    status: res.t.status,
    patientName: res.t.visit?.patient.fullName ?? '',
    doctorName: res.doctorName,
  };
}
export async function changeStatus(ticketId, action, s, ip) {
  const out = await db.$transaction(async (tx) => {
    // Kunci baris tiket: aksi ganda/serentak diproses bergantian (NFR-REL-06)
    await tx.$queryRaw`SELECT id FROM queue_tickets WHERE id = ${ticketId}::uuid FOR UPDATE`;
    const t = await tx.queueTicket.findUnique({ where: { id: ticketId }, include: { schedule: true } });
    if (!t) throw new AppError(404, 'NOT_FOUND', 'Antrean tidak ditemukan.');
    await assertCanOperate(s, t.schedule.doctorId, ip, 'queue_tickets', t.id);
    const from = t.status;
    let to;
    let skipped = t.skippedCount;
    if (action === 'attend') to = 'SEDANG_DIPERIKSA';
    else if (action === 'cancel') to = 'DIBATALKAN';
    else {
      const r = nextAfterSkip(t.skippedCount);
      to = r.status;
      skipped = r.skippedCount;
    }
    if (from === to || !canTransition(from, to)) {
      const msg =
        from === 'DIPANGGIL' && action === 'attend'
          ? 'Antrean ini sudah ditandai hadir.'
          : from === 'SEDANG_DIPERIKSA'
            ? 'Pasien sedang diperiksa. Selesaikan lewat rekam pelayanan.'
            : `Status antrean tidak dapat diubah dari kondisi ini (${QUEUE_STATUS_LABEL[from]}).`;
      throw new AppError(409, 'INVALID_TRANSITION', msg);
    }
    if (to === 'SEDANG_DIPERIKSA') {
      const other = await tx.queueTicket.findFirst({
        where: {
          queueDate: t.queueDate,
          schedule: { doctorId: t.schedule.doctorId },
          status: 'SEDANG_DIPERIKSA',
          id: { not: t.id },
        },
      });
      if (other) throw new AppError(409, 'DOCTOR_BUSY', 'Dokter masih memeriksa pasien lain.');
    }
    const u = await tx.queueTicket.update({
      where: { id: t.id },
      data: { status: to, skippedCount: skipped },
      include: { visit: true },
    });
    return { u, from, to };
  });
  await audit({
    userId: s.userId,
    action: 'QUEUE_STATUS',
    entity: 'queue_tickets',
    entityId: ticketId,
    detail: `No. ${out.u.queueNumber}: ${out.from} -> ${out.to}`,
    ip,
  });
  return {
    id: ticketId,
    number: out.u.queueNumber,
    status: out.to,
    visitId: out.u.visit?.id ?? null,
    skippedCount: out.u.skippedCount,
  };
}
