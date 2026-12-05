import { describe, expect, it } from 'vitest';
import {
  patientSchema,
  scheduleSchema,
  loginSchema,
  password,
  recordSchema,
  userCreateSchema,
} from '@/lib/validators';
const ok = { fullName: 'Andi', nikSim: '7371000000000001', birthDate: '1990-01-01', gender: 'L' };
describe('validasi (klien & server)', () => {
  it('pasien valid', () => expect(patientSchema.safeParse(ok).success).toBe(true));
  it('NIK harus 16 digit', () => {
    expect(patientSchema.safeParse({ ...ok, nikSim: '123' }).success).toBe(false);
    expect(patientSchema.safeParse({ ...ok, nikSim: '73710000000000AB' }).success).toBe(false);
  });
  it('tanggal lahir tidak boleh masa depan', () =>
    expect(patientSchema.safeParse({ ...ok, birthDate: '2999-01-01' }).success).toBe(false));
  it('telepon format Indonesia', () => {
    expect(patientSchema.safeParse({ ...ok, phone: '081234567890' }).success).toBe(true);
    expect(patientSchema.safeParse({ ...ok, phone: '12345' }).success).toBe(false);
    expect(patientSchema.safeParse({ ...ok, phone: '' }).success).toBe(true);
  });
  it('jadwal: jam selesai setelah mulai & kuota > 0', () => {
    const base = {
      doctorId: '8f0b2c4e-1111-4222-8333-444455556666',
      dayOfWeek: 1,
      startTime: '08:00',
      endTime: '12:00',
      quota: 20,
    };
    expect(scheduleSchema.safeParse(base).success).toBe(true);
    expect(scheduleSchema.safeParse({ ...base, endTime: '07:00' }).success).toBe(false);
    expect(scheduleSchema.safeParse({ ...base, quota: 0 }).success).toBe(false);
  });
  it('kebijakan kata sandi', () => {
    expect(password.safeParse('abc12345').success).toBe(true);
    expect(password.safeParse('abcdefgh').success).toBe(false);
    expect(password.safeParse('12345678').success).toBe(false);
    expect(password.safeParse('a1').success).toBe(false);
  });
  it('login & akun baru', () => {
    expect(loginSchema.safeParse({ username: '', password: 'x' }).success).toBe(false);
    expect(
      userCreateSchema.safeParse({
        username: 'Budi.Resep',
        fullName: 'Budi',
        role: 'RESEPSIONIS',
        password: 'abc12345',
      }).success,
    ).toBe(true);
    expect(
      userCreateSchema.safeParse({ username: 'x', fullName: 'Budi', role: 'DOKTER', password: 'abc12345' })
        .success,
    ).toBe(false);
  });
  it('tanda vital: angka koma & rentang', () => {
    const r = recordSchema.safeParse({ vitalSigns: { suhu: '37,5', sistolik: '120' } });
    expect(r.success && r.data.vitalSigns?.suhu).toBe(37.5);
    expect(recordSchema.safeParse({ vitalSigns: { suhu: 99 } }).success).toBe(false);
    expect(recordSchema.safeParse({ vitalSigns: { suhu: '' } }).success).toBe(true);
  });
});
