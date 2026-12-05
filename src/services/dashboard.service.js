import 'server-only';
import { db } from '@/lib/db';
import { ACTIVE_STATUSES } from '@/lib/constants';
import { addDays, dateOnlyToStr, dayOfWeekOf, toDateOnly, todayStr } from '@/lib/dates';
import { getBoards } from './queue.service';
/** Agregat dashboard sesuai role (FR-DSH-01..04). Dokter hanya melihat datanya sendiri. */
export async function summary(s) {
  const today = todayStr();
  const date = toDateOnly(today);
  const doctorScope = s.role === 'DOKTER' ? { schedule: { doctorId: s.doctorId ?? '' } } : {};
  const [counts, practicing, boards, trend] = await Promise.all([
    db.queueTicket.groupBy({
      by: ['status'],
      where: { queueDate: date, ...doctorScope },
      _count: { _all: true },
    }),
    db.schedule.findMany({
      where: {
        dayOfWeek: dayOfWeekOf(today),
        isActive: true,
        doctor: { isActive: true },
        ...(s.role === 'DOKTER' ? { doctorId: s.doctorId ?? '' } : {}),
      },
      select: { doctorId: true, quota: true },
    }),
    getBoards(s, today),
    db.queueTicket.groupBy({
      by: ['queueDate'],
      where: {
        queueDate: { gte: toDateOnly(addDays(today, -6)), lte: date },
        status: { not: 'DIBATALKAN' },
        ...doctorScope,
      },
      _count: { _all: true },
    }),
  ]);
  const c = (st) => counts.find((x) => x.status === st)?._count._all ?? 0;
  const totalToday = counts.filter((x) => x.status !== 'DIBATALKAN').reduce((a, x) => a + x._count._all, 0);
  const active = ACTIVE_STATUSES.reduce((a, st) => a + c(st), 0);
  const quotaTotal = practicing.reduce((a, x) => a + x.quota, 0);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return {
    date: today,
    kpi: {
      totalPatientsToday: totalToday,
      activeQueue: active,
      done: c('SELESAI'),
      doctorsPracticing: new Set(practicing.map((x) => x.doctorId)).size,
      quotaLeft: Math.max(0, quotaTotal - totalToday),
    },
    activeByDoctor: boards.boards.map((b) => ({
      scheduleId: b.scheduleId,
      doctorName: b.doctor.fullName,
      specialty: b.doctor.specialty,
      time: `${b.startTime}–${b.endTime}`,
      current: b.current ? { number: b.current.number, status: b.current.status } : null,
      waiting: b.waiting,
      used: b.used,
      quota: b.quota,
    })),
    last7Days: days.map((d) => ({
      date: d,
      count: trend.find((t) => dateOnlyToStr(t.queueDate) === d)?._count._all ?? 0,
    })),
  };
}
