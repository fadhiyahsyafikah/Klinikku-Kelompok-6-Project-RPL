/**
 * Uji konkurensi nomor antrean (NFR-REL-01 / TC-10).
 * Prasyarat: aplikasi berjalan (npm run dev) dengan database yang sudah di-seed, dan
 * ada dokter yang sedang praktik hari ini (jam praktik belum lewat).
 *   BASE_URL (default http://localhost:3000), DEMO_PASSWORD (default Klinik#2026)
 * Jalankan: npm run test:konkurensi
 */
import { describe, expect, it } from 'vitest';
const BASE = process.env.BASE_URL || 'http://localhost:3000';
const PW = process.env.DEMO_PASSWORD || 'Klinik#2026';
async function login(username) {
  const r = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password: PW }),
  });
  expect(r.status).toBe(200);
  return (r.headers.get('set-cookie') ?? '').split(';')[0];
}
describe('nomor antrean tanpa duplikat saat pendaftaran serentak', () => {
  it('20 permintaan paralel -> nomor unik & berurutan', async () => {
    const cookie = await login('resepsionis.demo');
    const h = { 'content-type': 'application/json', cookie };
    const boards = (await (await fetch(`${BASE}/api/queues`, { headers: h })).json()).data.boards;
    const open = boards.find((b) => b.isOpen && b.remaining >= 20);
    if (!open)
      return console.warn('Dilewati: tidak ada dokter dengan jam praktik terbuka & sisa kuota >= 20');
    const patients = (await (await fetch(`${BASE}/api/patients?q=RM-`, { headers: h })).json()).data.items;
    const free = patients.filter((p) => !open.tickets.some((t) => t.patient?.id === p.id)).slice(0, 20);
    if (free.length < 20)
      return console.warn('Dilewati: butuh 20 pasien tanpa antrean aktif pada dokter tersebut');
    const res = await Promise.all(
      free.map((p) =>
        fetch(`${BASE}/api/queues`, {
          method: 'POST',
          headers: h,
          body: JSON.stringify({ patientId: p.id, scheduleId: open.scheduleId }),
        }).then((r) => r.json()),
      ),
    );
    const nums = res
      .filter((r) => r.success)
      .map((r) => r.data.number)
      .sort((a, b) => a - b);
    expect(nums.length).toBe(20);
    expect(new Set(nums).size).toBe(20);
    expect(nums[19] - nums[0]).toBe(19); // berurutan tanpa celah
  });
});
