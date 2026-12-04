import { describe, expect, it } from 'vitest';
import { formatRmNumber, maskNik, parseRmSeq } from '@/lib/utils';
import { ageFromBirth, dayOfWeekOf, addDays, hmToMinutes, timeToStr, strToTime, todayStr } from '@/lib/dates';
import { roleForPath } from '@/lib/constants';
describe('utilitas', () => {
    it('maskNik menyembunyikan digit tengah (FR-PAS-06)', () => {
        expect(maskNik('7371000000000001')).toBe('7371********0001');
        expect(maskNik('7371000000000001')).toHaveLength(16);
    });
    it('nomor RM RM-YYYY-NNNNN', () => {
        expect(formatRmNumber(2026, 1)).toBe('RM-2026-00001');
        expect(formatRmNumber(2026, 123)).toBe('RM-2026-00123');
        expect(parseRmSeq('RM-2026-00020', 2026)).toBe(20);
        expect(parseRmSeq('RM-2025-00020', 2026)).toBe(0);
        expect(parseRmSeq(null, 2026)).toBe(0);
    });
    it('tanggal & waktu', () => {
        expect(dayOfWeekOf('2026-12-02')).toBe(3); // Rabu
        expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
        expect(hmToMinutes('13:30')).toBe(810);
        expect(timeToStr(strToTime('08:05'))).toBe('08:05');
        expect(ageFromBirth('2000-06-15', '2026-06-14')).toBe(25);
        expect(ageFromBirth('2000-06-15', '2026-06-15')).toBe(26);
        expect(todayStr(new Date('2026-12-01T17:00:00Z'))).toBe('2026-12-02'); // WITA = UTC+8
    });
    it('rute dilindungi per role', () => {
        expect(roleForPath('/admin/users')).toBe('ADMIN');
        expect(roleForPath('/resepsionis')).toBe('RESEPSIONIS');
        expect(roleForPath('/dokter/records/abc')).toBe('DOKTER');
        expect(roleForPath('/visits')).toBeNull();
        expect(roleForPath('/administrasi')).toBeNull();
    });
});
