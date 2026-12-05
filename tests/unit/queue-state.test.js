import { describe, expect, it } from 'vitest';
import { canTransition, isFinalStatus, nextAfterSkip, pickNext } from '@/lib/queue-state';
const t = (queueNumber, status, min = 0) => ({
  queueNumber,
  status,
  updatedAt: new Date(2026, 0, 1, 8, min),
});
describe('state machine antrean (BR-05..BR-09)', () => {
  it('transisi yang diizinkan', () => {
    expect(canTransition('MENUNGGU', 'DIPANGGIL')).toBe(true);
    expect(canTransition('DIPANGGIL', 'SEDANG_DIPERIKSA')).toBe(true);
    expect(canTransition('DIPANGGIL', 'DILEWATI')).toBe(true);
    expect(canTransition('DILEWATI', 'DIPANGGIL')).toBe(true);
    expect(canTransition('SEDANG_DIPERIKSA', 'SELESAI')).toBe(true);
  });
  it('transisi terlarang (TC-14)', () => {
    expect(canTransition('MENUNGGU', 'SEDANG_DIPERIKSA')).toBe(false);
    expect(canTransition('MENUNGGU', 'SELESAI')).toBe(false);
    expect(canTransition('SEDANG_DIPERIKSA', 'DIBATALKAN')).toBe(false);
    expect(canTransition('SELESAI', 'MENUNGGU')).toBe(false);
  });
  it('status SELESAI/DIBATALKAN final (BR-09)', () => {
    expect(isFinalStatus('SELESAI')).toBe(true);
    expect(isFinalStatus('DIBATALKAN')).toBe(true);
    expect(isFinalStatus('MENUNGGU')).toBe(false);
    for (const to of ['MENUNGGU', 'DIPANGGIL', 'SELESAI'])
      expect(canTransition('DIBATALKAN', to)).toBe(false);
  });
  it('dilewati 3 kali -> dibatalkan (BR-07)', () => {
    expect(nextAfterSkip(0)).toEqual({ status: 'DILEWATI', skippedCount: 1 });
    expect(nextAfterSkip(1)).toEqual({ status: 'DILEWATI', skippedCount: 2 });
    expect(nextAfterSkip(2)).toEqual({ status: 'DIBATALKAN', skippedCount: 3 });
  });
  it('pickNext: nomor menunggu terkecil lebih dulu, dilewati di akhir (BR-05)', () => {
    expect(pickNext([t(3, 'MENUNGGU'), t(1, 'DILEWATI'), t(2, 'MENUNGGU')])?.queueNumber).toBe(2);
    expect(pickNext([t(1, 'DILEWATI', 5), t(2, 'DILEWATI', 1)])?.queueNumber).toBe(2);
    expect(pickNext([t(1, 'SELESAI'), t(2, 'DIBATALKAN')])).toBeNull();
  });
});
