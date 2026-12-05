// Utilitas tanggal & waktu. Seluruh logika "hari ini" memakai zona waktu klinik (WITA).
export const APP_TZ = process.env.APP_TIMEZONE || 'Asia/Makassar';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function parts(d) {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const o = {};
  for (const p of f.formatToParts(d)) o[p.type] = p.value;
  return { y: o.year, m: o.month, d: o.day, h: parseInt(o.hour, 10), min: parseInt(o.minute, 10) };
}
/** 'YYYY-MM-DD' menurut zona waktu klinik. */
export function todayStr(now = new Date()) {
  const p = parts(now);
  return `${p.y}-${p.m}-${p.d}`;
}
/** Menit sejak tengah malam menurut zona waktu klinik. */
export function minutesNow(now = new Date()) {
  const p = parts(now);
  return p.h * 60 + p.min;
}
/** String 'YYYY-MM-DD' -> Date UTC tengah malam (cocok untuk kolom DATE). */
export function toDateOnly(s) {
  return new Date(`${s}T00:00:00.000Z`);
}
export function dateOnlyToStr(d) {
  return d.toISOString().slice(0, 10);
}
export function dayOfWeekOf(dateStr) {
  return toDateOnly(dateStr).getUTCDay();
}
export function addDays(dateStr, n) {
  const d = toDateOnly(dateStr);
  d.setUTCDate(d.getUTCDate() + n);
  return dateOnlyToStr(d);
}
/** Kolom TIME (Prisma -> Date 1970-01-01 UTC) -> 'HH:MM'. */
export function timeToStr(d) {
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}
export function strToTime(s) {
  return new Date(`1970-01-01T${s.slice(0, 5)}:00.000Z`);
}
export function hmToMinutes(hm) {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}
export function ageFromBirth(birth, ref = todayStr()) {
  const b = typeof birth === 'string' ? birth.slice(0, 10) : dateOnlyToStr(birth);
  const [by, bm, bd] = b.split('-').map(Number);
  const [ry, rm, rd] = ref.split('-').map(Number);
  let age = ry - by;
  if (rm < bm || (rm === bm && rd < bd)) age--;
  return age;
}
/** '2026-12-01' -> '01 Des 2026' */
export function fmtDate(s) {
  if (!s) return '-';
  const str = typeof s === 'string' ? s.slice(0, 10) : dateOnlyToStr(s);
  const [y, m, d] = str.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y}`;
}
/** Timestamp -> '01 Des 2026, 08:30 WITA' */
export function fmtDateTime(s) {
  if (!s) return '-';
  const d = typeof s === 'string' ? new Date(s) : s;
  const p = parts(d);
  return `${p.d} ${MONTHS[parseInt(p.m, 10) - 1]} ${p.y}, ${String(p.h).padStart(2, '0')}:${String(p.min).padStart(2, '0')} WITA`;
}
export function fmtTime(s) {
  if (!s) return '-';
  const d = typeof s === 'string' ? new Date(s) : s;
  const p = parts(d);
  return `${String(p.h).padStart(2, '0')}:${String(p.min).padStart(2, '0')}`;
}
export function greeting(now = new Date()) {
  const h = parts(now).h;
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}
