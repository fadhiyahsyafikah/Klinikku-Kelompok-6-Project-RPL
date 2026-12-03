-- =====================================================================
-- KlinikKu - 01_schema.sql
-- Skema PostgreSQL 16 (3NF) sesuai PRD Bagian 7 (Desain Basis Data).
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid(), crypt() bcrypt untuk seed

DROP TABLE IF EXISTS diagnosis_medicines, medicines, diagnoses,
                     audit_logs, record_addenda, medical_records, visits,
                     queue_tickets, patients, schedules, doctors, specialties,
                     users, roles CASCADE;
DROP TYPE IF EXISTS queue_status, record_status CASCADE;

-- ---------------------------------------------------------------------
-- Tipe enum
-- ---------------------------------------------------------------------
CREATE TYPE queue_status  AS ENUM ('MENUNGGU','DIPANGGIL','SEDANG_DIPERIKSA','SELESAI','DILEWATI','DIBATALKAN');
CREATE TYPE record_status AS ENUM ('DRAFT','FINAL');

-- ---------------------------------------------------------------------
-- roles & users
-- ---------------------------------------------------------------------
CREATE TABLE roles (
    id    serial      PRIMARY KEY,
    name  varchar(20) NOT NULL UNIQUE          -- ADMIN, RESEPSIONIS, DOKTER
);

CREATE TABLE users (
    id                 uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id            int          NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    username           varchar(50)  NOT NULL UNIQUE,
    password_hash      varchar(100) NOT NULL,             -- hash bcrypt
    full_name          varchar(100),                      -- nama tampilan staf; untuk DOKTER diambil dari doctors.full_name (3NF)
    is_active          boolean      NOT NULL DEFAULT true,
    failed_login_count int          NOT NULL DEFAULT 0 CHECK (failed_login_count >= 0),
    locked_until       timestamptz,
    last_login_at      timestamptz,
    created_at         timestamptz  NOT NULL DEFAULT now(),
    updated_at         timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX idx_users_role ON users(role_id);

-- ---------------------------------------------------------------------
-- specialties (poli), doctors, schedules
-- ---------------------------------------------------------------------
CREATE TABLE specialties (
    id          serial      PRIMARY KEY,
    name        varchar(60) NOT NULL UNIQUE,
    description text
);

CREATE TABLE doctors (
    id             uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        uuid         NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,   -- 1 akun = 1 dokter
    specialty_id   int          NOT NULL REFERENCES specialties(id) ON DELETE RESTRICT,
    full_name      varchar(120) NOT NULL,
    phone          varchar(20),
    str_number_sim varchar(30)  NOT NULL UNIQUE,                                           -- STR simulasi
    is_active      boolean      NOT NULL DEFAULT true,
    created_at     timestamptz  NOT NULL DEFAULT now(),
    updated_at     timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX idx_doctors_specialty ON doctors(specialty_id);

CREATE TABLE schedules (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id   uuid        NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
    day_of_week smallint    NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),   -- 0=Minggu, 1=Senin ... 6=Sabtu
    start_time  time        NOT NULL,
    end_time    time        NOT NULL,
    quota       int         NOT NULL CHECK (quota > 0),
    is_active   boolean     NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT chk_schedule_time CHECK (end_time > start_time)
);
CREATE INDEX idx_schedules_doctor_day ON schedules(doctor_id, day_of_week);

-- ---------------------------------------------------------------------
-- patients
-- ---------------------------------------------------------------------
CREATE TABLE patients (
    id                uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    medical_record_no varchar(15)  NOT NULL UNIQUE CHECK (medical_record_no ~ '^RM-[0-9]{4}-[0-9]{5}$'),
    nik_sim           char(16)     NOT NULL UNIQUE CHECK (nik_sim ~ '^[0-9]{16}$'),   -- data simulasi
    full_name         varchar(120) NOT NULL,
    birth_date        date         NOT NULL,
    gender            char(1)      NOT NULL CHECK (gender IN ('L','P')),
    address           text,
    phone             varchar(20),
    created_at        timestamptz  NOT NULL DEFAULT now(),
    updated_at        timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX idx_patients_name ON patients(full_name);
-- (UNIQUE pada medical_record_no dan nik_sim otomatis membuat index pencarian)

-- ---------------------------------------------------------------------
-- queue_tickets & visits
-- ---------------------------------------------------------------------
CREATE TABLE queue_tickets (
    id             uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_id    uuid         NOT NULL REFERENCES schedules(id) ON DELETE RESTRICT,
    queue_date     date         NOT NULL,
    queue_number   int          NOT NULL CHECK (queue_number > 0),
    status         queue_status NOT NULL DEFAULT 'MENUNGGU',
    called_at      timestamptz,
    skipped_count  int          NOT NULL DEFAULT 0 CHECK (skipped_count >= 0),
    created_at     timestamptz  NOT NULL DEFAULT now(),
    updated_at     timestamptz  NOT NULL DEFAULT now(),
    -- pengaman terakhir terhadap nomor antrean ganda (NFR-REL-01)
    CONSTRAINT uq_queue_number UNIQUE (schedule_id, queue_date, queue_number)
);
CREATE INDEX idx_queue_board ON queue_tickets(schedule_id, queue_date, status);
CREATE INDEX idx_queue_date  ON queue_tickets(queue_date);

CREATE TABLE visits (
    id               uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id       uuid        NOT NULL REFERENCES patients(id)       ON DELETE RESTRICT,
    queue_ticket_id  uuid        NOT NULL UNIQUE REFERENCES queue_tickets(id) ON DELETE RESTRICT,  -- 1 kunjungan = 1 tiket
    registered_by    uuid        NOT NULL REFERENCES users(id)          ON DELETE RESTRICT,
    chief_complaint  text,
    created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_visits_patient ON visits(patient_id, created_at DESC);

-- ---------------------------------------------------------------------
-- Referensi diagnosis & obat (data referensi simulasi; BUKAN manajemen stok)
-- ---------------------------------------------------------------------
CREATE TABLE diagnoses (
    id    serial       PRIMARY KEY,
    code  varchar(10)  NOT NULL UNIQUE,      -- kode ICD-10
    name  varchar(120) NOT NULL
);
CREATE INDEX idx_diagnoses_name ON diagnoses(name);

CREATE TABLE medicines (
    id          serial       PRIMARY KEY,
    name        varchar(120) NOT NULL UNIQUE,   -- nama generik + kekuatan
    form        varchar(30)  NOT NULL,          -- Tablet, Kapsul, Sirup, Krim, dst.
    category    varchar(50)  NOT NULL,          -- golongan obat
    usual_dose  text         NOT NULL           -- dosis lazim (referensi simulasi)
);
CREATE INDEX idx_medicines_name ON medicines(name);

CREATE TABLE diagnosis_medicines (               -- obat yang lazim dipakai untuk suatu diagnosis
    diagnosis_id int NOT NULL REFERENCES diagnoses(id) ON DELETE CASCADE,
    medicine_id  int NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
    PRIMARY KEY (diagnosis_id, medicine_id)
);
CREATE INDEX idx_dm_medicine ON diagnosis_medicines(medicine_id);

-- ---------------------------------------------------------------------
-- medical_records, record_addenda, audit_logs
-- ---------------------------------------------------------------------
CREATE TABLE medical_records (
    id                uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    visit_id          uuid          NOT NULL UNIQUE REFERENCES visits(id)  ON DELETE RESTRICT,   -- 1 kunjungan = 1 rekam
    created_by        uuid          NOT NULL REFERENCES doctors(id)        ON DELETE RESTRICT,
    complaint         text,                          -- keluhan (anamnesis) oleh dokter
    vital_signs       jsonb,                         -- tekanan darah, suhu, nadi, napas, SpO2, BB, TB (simulasi)
    diagnosis_id      int           REFERENCES diagnoses(id) ON DELETE RESTRICT,
    diagnosis_sim     text,
    treatment         text,
    prescription_note text,
    status            record_status NOT NULL DEFAULT 'DRAFT',
    finalized_at      timestamptz,
    created_at        timestamptz   NOT NULL DEFAULT now(),
    updated_at        timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT chk_final_consistency CHECK ((status = 'FINAL') = (finalized_at IS NOT NULL))
);
CREATE INDEX idx_records_creator ON medical_records(created_by);

CREATE TABLE record_addenda (
    id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    medical_record_id uuid        NOT NULL REFERENCES medical_records(id) ON DELETE RESTRICT,
    created_by        uuid        NOT NULL REFERENCES doctors(id)         ON DELETE RESTRICT,
    note              text        NOT NULL,
    created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_addenda_record ON record_addenda(medical_record_id);

CREATE TABLE audit_logs (
    id          serial       PRIMARY KEY,
    user_id     uuid         REFERENCES users(id) ON DELETE RESTRICT,   -- NULL untuk login gagal / tidak dikenal
    action      varchar(40)  NOT NULL,                                  -- LOGIN, VIEW_RECORD, ACCESS_DENIED, ...
    entity      varchar(40),
    entity_id   varchar(64),
    detail      varchar(255),
    ip_address  varchar(64),
    created_at  timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_user    ON audit_logs(user_id);
CREATE INDEX idx_audit_action  ON audit_logs(action);