// Skema Zod: dipakai SAMA di klien (validasi form) dan server (NFR-SEC-04).
import { z } from 'zod';
import { todayStr } from './dates';
const req = (msg = 'Wajib diisi') =>
  z.string({ required_error: msg, invalid_type_error: msg }).trim().min(1, msg);
const optText = (max) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter`)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));
const phone = z
  .string()
  .trim()
  .regex(/^(\+62|62|0)[0-9]{8,13}$/, 'Nomor telepon tidak valid. Contoh: 081234567890')
  .optional()
  .nullable()
  .or(z.literal('').transform(() => null))
  .transform((v) => v || null);
const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format jam HH:MM (contoh 08:00)');
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal tidak valid');
const uuid = z.string().uuid('ID tidak valid');
export const password = z
  .string({ required_error: 'Kata sandi wajib diisi' })
  .min(8, 'Kata sandi minimal 8 karakter')
  .max(72, 'Kata sandi terlalu panjang')
  .regex(/[A-Za-z]/, 'Kata sandi harus mengandung huruf')
  .regex(/[0-9]/, 'Kata sandi harus mengandung angka');
export const loginSchema = z.object({
  username: req('Nama pengguna wajib diisi').max(50),
  password: z.string({ required_error: 'Kata sandi wajib diisi' }).min(1, 'Kata sandi wajib diisi').max(200),
});
const usernameField = z
  .string({ required_error: 'Nama pengguna wajib diisi' })
  .trim()
  .toLowerCase()
  .min(4, 'Nama pengguna minimal 4 karakter')
  .max(50)
  .regex(/^[a-z0-9._-]+$/, 'Hanya huruf kecil, angka, titik, garis bawah, dan strip');
export const userCreateSchema = z.object({
  username: usernameField,
  fullName: req('Nama lengkap wajib diisi').pipe(z.string().max(100)),
  role: z.enum(['ADMIN', 'RESEPSIONIS'], { errorMap: () => ({ message: 'Pilih peran' }) }),
  password,
});
export const userUpdateSchema = z.object({
  fullName: z.string().trim().min(1, 'Nama wajib diisi').max(100).optional(),
  isActive: z.boolean().optional(),
  newPassword: password.optional(),
});
export const patientSchema = z.object({
  fullName: req('Nama lengkap wajib diisi').pipe(z.string().max(120, 'Maksimal 120 karakter')),
  nikSim: z
    .string({ required_error: 'NIK wajib diisi' })
    .trim()
    .regex(/^\d{16}$/, 'NIK harus 16 digit angka'),
  birthDate: dateStr.refine((v) => v <= todayStr(), 'Tanggal lahir tidak boleh di masa depan'),
  gender: z.enum(['L', 'P'], { errorMap: () => ({ message: 'Pilih jenis kelamin' }) }),
  address: optText(500),
  phone,
});
export const doctorCreateSchema = z.object({
  username: usernameField,
  password,
  fullName: req('Nama dokter wajib diisi').pipe(z.string().max(120)),
  specialtyId: z.coerce.number({ invalid_type_error: 'Pilih poli' }).int().positive('Pilih poli'),
  phone,
  strNumberSim: req('Nomor STR simulasi wajib diisi').pipe(z.string().max(30)),
});
export const doctorUpdateSchema = z.object({
  fullName: z.string().trim().min(1, 'Nama wajib diisi').max(120).optional(),
  specialtyId: z.coerce.number().int().positive().optional(),
  phone: phone.optional(),
  strNumberSim: z.string().trim().min(1).max(30).optional(),
  isActive: z.boolean().optional(),
});
export const specialtySchema = z.object({
  name: req('Nama poli wajib diisi').pipe(z.string().max(60)),
  description: optText(300),
});
export const scheduleSchema = z
  .object({
    doctorId: uuid,
    dayOfWeek: z.coerce.number().int().min(0).max(6),
    startTime: hm,
    endTime: hm,
    quota: z.coerce
      .number({ invalid_type_error: 'Kuota harus angka' })
      .int()
      .positive('Kuota harus lebih dari 0')
      .max(500),
  })
  .refine((v) => v.endTime > v.startTime, {
    path: ['endTime'],
    message: 'Jam selesai harus setelah jam mulai',
  });
export const scheduleUpdateSchema = z.object({
  dayOfWeek: z.coerce.number().int().min(0).max(6).optional(),
  startTime: hm.optional(),
  endTime: hm.optional(),
  quota: z.coerce.number().int().positive('Kuota harus lebih dari 0').max(500).optional(),
  isActive: z.boolean().optional(),
});
export const queueCreateSchema = z.object({
  patientId: uuid,
  scheduleId: uuid,
  chiefComplaint: optText(500),
});
export const callNextSchema = z.object({ scheduleId: uuid.optional() });
const num = (min, max, label) =>
  z
    .union([
      z.number(),
      z
        .string()
        .trim()
        .length(0)
        .transform(() => undefined),
      z.string().transform((s) => Number(s.replace(',', '.'))),
    ])
    .optional()
    .nullable()
    .transform((v) => (v === null || v === undefined || Number.isNaN(v) ? undefined : v))
    .refine((v) => v === undefined || (v >= min && v <= max), `${label} harus antara ${min}–${max}`);
export const vitalSignsSchema = z.object({
  sistolik: num(50, 300, 'Sistolik'),
  diastolik: num(30, 200, 'Diastolik'),
  suhu: num(30, 45, 'Suhu'),
  nadi: num(20, 250, 'Nadi'),
  napas: num(5, 80, 'Napas'),
  spo2: num(50, 100, 'SpO₂'),
  berat_badan: num(1, 400, 'Berat badan'),
  tinggi_badan: num(30, 250, 'Tinggi badan'),
});
export const recordSchema = z.object({
  complaint: optText(2000),
  vitalSigns: vitalSignsSchema.optional(),
  diagnosisId: z.coerce.number().int().positive().optional().nullable(),
  diagnosisSim: optText(1000),
  treatment: optText(2000),
  prescriptionNote: optText(3000),
});
export const recordCreateSchema = recordSchema.extend({ visitId: uuid });
export const addendumSchema = z.object({
  note: req('Catatan koreksi wajib diisi').pipe(z.string().max(2000)),
});
/** Hasil validasi klien: peta field -> pesan error pertama. */
export function validate(schema, values) {
  const r = schema.safeParse(values);
  if (r.success) return { data: r.data, errors: {} };
  const errors = {};
  for (const i of r.error.issues) {
    const k = i.path.join('.') || '_';
    if (!errors[k]) errors[k] = i.message;
  }
  return { data: null, errors };
}
