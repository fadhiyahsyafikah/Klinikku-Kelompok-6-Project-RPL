import { ACTIVE_STATUSES, MAX_SKIPPED } from './constants';
/**
 * State machine tiket antrean (NFR-REL-03, BR-05..BR-09).
 * SEDANG_DIPERIKSA -> SELESAI hanya terjadi lewat finalisasi rekam (BR-08).
 */
export const TRANSITIONS = {
  MENUNGGU: ['DIPANGGIL', 'DIBATALKAN'],
  DIPANGGIL: ['SEDANG_DIPERIKSA', 'DILEWATI', 'DIBATALKAN'],
  SEDANG_DIPERIKSA: ['SELESAI'],
  DILEWATI: ['DIPANGGIL', 'DIBATALKAN'],
  SELESAI: [],
  DIBATALKAN: [],
};
export function canTransition(from, to) {
  return TRANSITIONS[from].includes(to);
}
export function isFinalStatus(s) {
  return s === 'SELESAI' || s === 'DIBATALKAN'; // BR-09
}
export function isActiveStatus(s) {
  return ACTIVE_STATUSES.includes(s);
}
/** Hasil saat pasien dilewati (BR-07): status berikutnya dan jumlah lewat baru. */
export function nextAfterSkip(skippedCount) {
  const count = skippedCount + 1;
  return { status: count >= MAX_SKIPPED ? 'DIBATALKAN' : 'DILEWATI', skippedCount: count };
}
/**
 * Pilih tiket berikutnya untuk dipanggil (BR-05): MENUNGGU menurut nomor terkecil;
 * bila habis, DILEWATI yang paling lama menunggu (kembali ke akhir antrean).
 */
export function pickNext(tickets) {
  const waiting = tickets
    .filter((t) => t.status === 'MENUNGGU')
    .sort((a, b) => a.queueNumber - b.queueNumber);
  if (waiting.length) return waiting[0];
  const skipped = tickets
    .filter((t) => t.status === 'DILEWATI')
    .sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime());
  return skipped[0] ?? null;
}
