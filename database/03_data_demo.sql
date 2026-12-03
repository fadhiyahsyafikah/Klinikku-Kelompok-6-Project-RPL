-- =====================================================================
-- KlinikKu - 03_data_demo.sql   (OPSIONAL)
-- Membuat data kunjungan simulasi agar dashboard, grafik 7 hari, riwayat, dan
-- papan antrean langsung terisi saat demo:
--   * 6 hari ke belakang : antrean SELESAI + rekam pelayanan FINAL
--   * hari ini           : antrean berjalan (selesai, diperiksa, menunggu)
-- Tanggal dihitung otomatis dari hari ini (zona waktu Asia/Makassar).
-- Jalankan SETELAH 02_seed.sql. Aman diulang (data kunjungan lama dihapus dulu).
-- Catatan: bila hari ini hari Minggu, tidak ada dokter yang praktik sehingga
-- antrean hari ini kosong (data 6 hari ke belakang tetap dibuat).
-- =====================================================================

DO $demo$
DECLARE
  v_today  date := (now() AT TIME ZONE 'Asia/Makassar')::date;
  v_reg    uuid := (SELECT id FROM users WHERE username = 'resepsionis.demo');
  v_np     int  := (SELECT count(*) FROM patients);
  sch      record;
  d        int;
  n        int;
  k        int;
  v_date   date;
  v_ticket uuid;
  v_visit  uuid;
  v_status queue_status;
  v_diag   int;
  v_codes  text[];
  v_pid    uuid;
  v_seq    int := 0;
  v_rx     text;
  v_complaints text[] := ARRAY['Demam sejak 2 hari','Batuk dan pilek','Nyeri ulu hati','Sakit kepala berulang','Kontrol rutin',
                               'Nyeri sendi lutut','Gatal-gatal pada kulit','Mual dan diare','Nyeri gigi','Sesak napas ringan'];
BEGIN
  -- bersihkan data kunjungan lama (aman: hanya tabel transaksi)
  DELETE FROM record_addenda;
  DELETE FROM medical_records;
  DELETE FROM visits;
  DELETE FROM queue_tickets;

  CREATE TEMP TABLE _spec_diag (spec text, codes text[]) ON COMMIT DROP;
  INSERT INTO _spec_diag VALUES
    ('Umum', ARRAY['J06.9', 'A09', 'K30', 'R50.9', 'I10', 'J00']),
    ('Anak', ARRAY['J06.9', 'A09', 'R50.9', 'J03.9', 'B83.9', 'L20.9']),
    ('Penyakit Dalam', ARRAY['I10', 'E11.9', 'K29.7', 'E78.5', 'M10.9']),
    ('Kebidanan & Kandungan', ARRAY['Z34.9', 'B37.3', 'D50.9']),
    ('Bedah Umum', ARRAY['T14.1', 'L01.0']),
    ('THT-KL', ARRAY['J30.4', 'H66.9', 'H61.2', 'J01.9']),
    ('Mata', ARRAY['H10.9']),
    ('Kulit & Kelamin', ARRAY['B35.9', 'L20.9', 'L70.0', 'B86']),
    ('Saraf', ARRAY['G43.9', 'R42', 'M79.2', 'G44.2']),
    ('Jantung & Pembuluh Darah', ARRAY['I10', 'I20.9', 'I50.9']),
    ('Paru', ARRAY['J45.9', 'J18.9', 'J20.9', 'A15.0']),
    ('Gigi & Mulut', ARRAY['K02.9', 'K04.0', 'K05.1']),
    ('Ortopedi', ARRAY['M19.9', 'M25.5', 'S93.4', 'M54.5']),
    ('Kesehatan Jiwa', ARRAY['F41.9']),
    ('Urologi', ARRAY['N39.0', 'N40']),
    ('Gizi Klinik', ARRAY['E66.9', 'D50.9', 'E11.9']),
    ('Rehabilitasi Medik', ARRAY['M54.5', 'M19.9', 'M79.1']);

  FOR d IN 0..6 LOOP
    v_date := v_today - d;
    FOR sch IN
      SELECT s.id AS schedule_id, s.quota, doc.id AS doctor_id, sp.name AS spec
      FROM schedules s
      JOIN doctors doc     ON doc.id = s.doctor_id
      JOIN specialties sp  ON sp.id  = doc.specialty_id
      WHERE s.is_active AND s.day_of_week = EXTRACT(DOW FROM v_date)::int
      ORDER BY s.id
    LOOP
      v_seq := v_seq + 1;
      SELECT codes INTO v_codes FROM _spec_diag WHERE spec = sch.spec;
      n := LEAST(sch.quota, 2 + (v_seq % 5));          -- 2..6 pasien per sesi
      FOR k IN 1..n LOOP
        v_pid := (SELECT id FROM patients ORDER BY medical_record_no OFFSET ((v_seq * 3 + k * 7) % v_np) LIMIT 1);

        IF d > 0 THEN
          v_status := 'SELESAI';
        ELSIF k = 1 THEN
          v_status := 'SELESAI';
        ELSIF k = 2 AND sch.spec = 'Umum' AND v_seq % 2 = 1 THEN
          v_status := 'SEDANG_DIPERIKSA';
        ELSIF k = 3 AND sch.spec = 'Umum' AND v_seq % 2 = 1 THEN
          v_status := 'DILEWATI';
        ELSE
          v_status := 'MENUNGGU';
        END IF;

        -- hindari pasien ganda pada sesi yang sama
        IF EXISTS (SELECT 1 FROM visits v JOIN queue_tickets t ON t.id = v.queue_ticket_id
                   WHERE t.schedule_id = sch.schedule_id AND t.queue_date = v_date AND v.patient_id = v_pid) THEN
          CONTINUE;
        END IF;

        INSERT INTO queue_tickets (schedule_id, queue_date, queue_number, status, called_at, skipped_count)
        VALUES (sch.schedule_id, v_date, k, v_status,
                CASE WHEN v_status IN ('SELESAI','SEDANG_DIPERIKSA','DILEWATI') THEN now() - interval '30 minutes' END,
                CASE WHEN v_status = 'DILEWATI' THEN 1 ELSE 0 END)
        RETURNING id INTO v_ticket;

        INSERT INTO visits (patient_id, queue_ticket_id, registered_by, chief_complaint)
        VALUES (v_pid, v_ticket, v_reg, v_complaints[1 + (v_seq + k) % array_length(v_complaints,1)])
        RETURNING id INTO v_visit;

        IF v_status = 'SELESAI' THEN
          SELECT id INTO v_diag FROM diagnoses WHERE code = v_codes[1 + (v_seq + k) % array_length(v_codes,1)];
          SELECT string_agg(x.name || ' - ' || x.usual_dose, E'\n') INTO v_rx
          FROM (SELECT m.name, m.usual_dose FROM diagnosis_medicines dm JOIN medicines m ON m.id = dm.medicine_id
                WHERE dm.diagnosis_id = v_diag ORDER BY m.id LIMIT 2) x;

          INSERT INTO medical_records (visit_id, created_by, complaint, vital_signs, diagnosis_id, diagnosis_sim,
                                       treatment, prescription_note, status, finalized_at)
          SELECT v_visit, sch.doctor_id,
                 v_complaints[1 + (v_seq + k) % array_length(v_complaints,1)],
                 jsonb_build_object('sistolik', 110 + (v_seq*3 + k*5) % 35, 'diastolik', 70 + (v_seq + k*3) % 20,
                                    'suhu', round((36.2 + ((v_seq + k) % 18) / 10.0)::numeric, 1),
                                    'nadi', 68 + (v_seq*2 + k) % 25, 'napas', 16 + (v_seq + k) % 6, 'spo2', 96 + (k % 4)),
                 dg.id, dg.name,
                 'Edukasi pasien, istirahat cukup, dan kontrol bila keluhan menetap (data simulasi).',
                 COALESCE(v_rx, 'Tidak ada resep obat (edukasi diet dan aktivitas fisik).'),
                 'FINAL', (v_date::timestamp + time '10:00') AT TIME ZONE 'Asia/Makassar'
          FROM diagnoses dg WHERE dg.id = v_diag;
        END IF;
      END LOOP;
    END LOOP;
  END LOOP;
END
$demo$;

SELECT queue_date, count(*) AS jumlah_antrean,
       count(*) FILTER (WHERE status = 'SELESAI') AS selesai
FROM queue_tickets GROUP BY queue_date ORDER BY queue_date DESC;
