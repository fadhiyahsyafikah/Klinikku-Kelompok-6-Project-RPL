<div align="center">

<!-- Project Banner -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f766e,100:14b8a6&height=200&section=header&text=KlinikKu&fontSize=70&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Pendaftaran%20%E2%80%A2%20Antrean%20%E2%80%A2%20Rekam%20Pelayanan&descAlignY=60&descSize=20" alt="KlinikKu banner" width="100%" />

### 🏥 Pelayanan klinik yang tertata, tenang, dan mudah.

Sistem informasi klinik untuk **pendaftaran pasien, antrean real-time, dan rekam pelayanan**, dalam satu aplikasi.

<p>
  <img src="https://img.shields.io/badge/Next.js-App%20Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-18%2B-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
</p>

<p>
  <a href="#-tentang-proyek">Tentang</a> •
  <a href="#-fitur-unggulan">Fitur</a> •
  <a href="#-preview">Preview</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-memulai">Memulai</a> •
  <a href="#-alur-antrean">Alur Antrean</a> •
  <a href="#️-keamanan">Keamanan</a> •
  <a href="#️-struktur-proyek">Struktur</a> •
  <a href="#-api-endpoints">API</a> •
  <a href="#-pengujian">Test</a>
</p>

</div>

---

## 📖 Tentang Proyek

**KlinikKu** adalah aplikasi web manajemen klinik yang menyatukan tiga pekerjaan utama klinik yang biasanya terpisah-pisah: **mendaftarkan pasien**, **mengatur antrean dokter**, dan **mencatat hasil pemeriksaan**.

### 🎯 Masalah yang dipecahkan

| Masalah di klinik | Solusi di KlinikKu |
| --- | --- |
| Nomor antrean ganda ketika banyak pasien didaftarkan bersamaan | Nomor dikunci di tingkat database (`SELECT ... FOR UPDATE` + `UNIQUE`) sehingga tidak pernah bentrok |
| Dokter tidak tahu siapa pasien berikutnya | Papan antrean yang menyegarkan diri tiap 5 detik dengan aturan panggilan otomatis |
| Rekam medis bisa diubah diam-diam | Rekam yang sudah **FINAL** terkunci, koreksi hanya lewat **addendum** yang tercatat |
| Data pasien terlihat oleh semua orang | Akses per peran, NIK dimasking, dan setiap akses sensitif masuk **audit log** |
| Jadwal dokter bertabrakan | Validasi bentrok jadwal dan kuota harian otomatis |

> 🧪 **Catatan:** Data pada aplikasi ini adalah **data simulasi** (NIK, STR, dan diagnosis bersifat contoh) untuk keperluan belajar dan demo.

---

## ✨ Fitur Unggulan

<table>
<tr>
<td width="50%" valign="top">

### 🔐 Autentikasi & Peran
- Login dengan sesi **JWT** di cookie `httpOnly`
- 3 peran: **Admin**, **Resepsionis**, **Dokter**
- Akun terkunci otomatis setelah gagal login berulang
- Akun yang dinonaktifkan langsung kehilangan akses

### 🧑‍⚕️ Pasien & Pendaftaran
- Nomor rekam medis otomatis `RM-YYYY-NNNNN`
- Pencarian berdasarkan nama, nomor RM, atau NIK
- NIK **dimasking** di daftar (`7371********0001`)

### 📅 Dokter, Poli & Jadwal
- Kelola dokter, poli (spesialisasi), dan jadwal praktik
- Jam praktik, kuota harian, dan **deteksi jadwal bentrok**

</td>
<td width="50%" valign="top">

### 🎫 Antrean Real-Time
- Papan antrean per dokter, auto-refresh **5 detik**
- Tombol **Panggil Berikutnya**, hadir, lewati, batalkan
- Pasien yang dilewati 3 kali otomatis dibatalkan
- **Cetak tiket** antrean ukuran 80 mm (hitam-putih kontras tinggi)

### 📝 Rekam Pelayanan
- Tanda vital (tensi, suhu, nadi, napas, SpO₂, BB, TB)
- Pencarian **diagnosis** + saran **obat** per diagnosis
- Status **DRAFT → FINAL**, finalisasi otomatis menyelesaikan antrean
- **Addendum** untuk koreksi rekam final

### 📊 Dashboard per Peran
- KPI hari ini, antrean aktif per dokter, tren 7 hari terakhir

</td>
</tr>
</table>

### 🧩 Detail kecil yang bikin nyaman dipakai

- 🔡 Ukuran teks bisa diatur pengguna lewat tombol **A- A A+**
- 📱 Responsif: input 16 px di ponsel, sidebar menu yang bisa dilipat
- ♿ Aksesibel: `aria-label`, `aria-current`, fokus jelas, dan menghormati `prefers-reduced-motion`
- 🔔 Notifikasi toast, skeleton loading, dan state kosong/error yang ramah
- 🕒 Zona waktu **Asia/Makassar (WITA)** di seluruh perhitungan tanggal & jam praktik

---

## 👀 Preview

<!-- Add application screenshots here -->

> 📸 Tambahkan tangkapan layar ke folder `docs/screenshots/` lalu aktifkan tabel di bawah.

<!--
| Login | Dashboard Admin |
| :---: | :---: |
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Papan Antrean | Rekam Pelayanan |
| :---: | :---: |
| ![Antrean](docs/screenshots/queue.png) | ![Rekam](docs/screenshots/record.png) |
-->

---

## 👥 Peran & Hak Akses

| Menu | 👑 Admin | 🧾 Resepsionis | 🩺 Dokter |
| --- | :---: | :---: | :---: |
| Dashboard | ✅ | ✅ | ✅ (data sendiri) |
| Kelola Pengguna | ✅ | ❌ | ❌ |
| Kelola Dokter & Poli | ✅ | ❌ | ❌ |
| Kelola Jadwal Pelayanan | ✅ | 👁️ lihat | 👁️ jadwal sendiri |
| Data Pasien | 👁️ lihat | ✅ kelola | 👁️ pasien yang ditangani |
| Antrean | 👁️ lihat | ✅ daftar & kelola | ✅ panggil & periksa |
| Rekam Pelayanan | 👁️ baca (tercatat audit) | ❌ ditolak | ✅ isi & finalkan |
| Riwayat Kunjungan | ✅ | ✅ | ✅ pasien sendiri |

Setiap peran punya halaman beranda sendiri setelah login:

```text
ADMIN        →  /admin/dashboard
RESEPSIONIS  →  /resepsionis/dashboard
DOKTER       →  /dokter/dashboard
```

---

## 🧰 Tech Stack

| Lapisan | Teknologi |
| --- | --- |
| **Frontend** | Next.js (App Router) • React • Tailwind CSS • TanStack Query • Radix UI Dialog • Recharts • Lucide Icons • Fontsource (Inter & JetBrains Mono) |
| **Backend** | Next.js Route Handlers • Layer service • Zod (validasi bersama klien/server) • `jose` (JWT) • `bcryptjs` |
| **Database** | PostgreSQL • Prisma ORM |
| **Tools** | Vitest • ESLint/Prettier (opsional) • Docker Compose (opsional) • pgAdmin 4 |

---

## 🚀 Memulai

### Prasyarat

- **Node.js** 18.18+ (disarankan 20 LTS)
- **npm**
- **PostgreSQL** 14+ (mis. lewat pgAdmin 4 atau Docker)

### Instalasi

1. **Clone** repository.

   ```bash
   git clone https://github.com/username/klinikku.git
   ```

2. Masuk ke direktori project.

   ```bash
   cd klinikku
   ```

3. **Install** dependensi.

   ```bash
   npm install
   ```

4. **Siapkan environment** variabel.

   ```bash
   # macOS / Linux
   cp .env.example .env

   # Windows (CMD)
   copy .env.example .env
   ```

   Lalu ubah nilai-nilai penting di `.env`:

   | Variabel | Fungsi | Contoh |
   | --- | --- | --- |
   | `DATABASE_URL` | Koneksi PostgreSQL | `postgresql://postgres:password@localhost:5432/klinikku?schema=public` |
   | `JWT_SECRET` | Kunci tanda tangan sesi, **min. 32 karakter** | lihat perintah di bawah |
   | `JWT_EXPIRES_IN` | Masa berlaku sesi | `8h` |
   | `BCRYPT_COST` | Cost hash kata sandi (minimal 12) | `12` |
   | `LOGIN_MAX_ATTEMPTS` | Batas gagal login sebelum akun dikunci | `5` |
   | `LOGIN_LOCK_MINUTES` | Lama akun dikunci | `15` |
   | `NEXT_PUBLIC_DEMO_HINT` | Tampilkan bantuan akun demo di halaman login | `true` (matikan di produksi) |
   | `TZ` | Zona waktu server | `Asia/Makassar` |

   Membuat `JWT_SECRET` acak:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

5. **Siapkan database.** Buat database `klinikku` di pgAdmin, lalu jalankan skrip SQL berurutan:

   ```bash
   psql "$DATABASE_URL" -f database/01_schema.sql   # struktur tabel (sumber utama skema)
   psql "$DATABASE_URL" -f database/02_seed.sql     # data demo: akun, dokter, jadwal, diagnosis, obat
   npx prisma generate                              # membuat Prisma Client
   ```

   > 💡 `prisma/schema.prisma` mencerminkan skema SQL. Bila skema SQL diubah, jalankan `npx prisma db pull` lalu `npx prisma generate`.

6. **Jalankan** development server.

   ```bash
   npm run dev
   ```

   Buka **http://localhost:3000** 🎉

### 🔑 Akun Demo

Tersedia bila `NEXT_PUBLIC_DEMO_HINT="true"` dan database sudah di-seed.

| Peran | Username | Kata sandi |
| --- | --- | --- |
| 👑 Admin | `admin.demo` | `Klinik#2026` |
| 🧾 Resepsionis | `resepsionis.demo` | `Klinik#2026` |
| 🩺 Dokter Umum | `dokter.umum.demo` | `Klinik#2026` |
| 👶 Dokter Anak | `dokter.anak.demo` | `Klinik#2026` |

> ⚠️ Kata sandi demo hanya untuk pengembangan. **Wajib diganti** dan `NEXT_PUBLIC_DEMO_HINT` dimatikan sebelum dipakai di luar demo.

### 🩺 Cek Kesehatan Aplikasi

```bash
curl http://localhost:3000/api/health
# {"success":true,"data":{"status":"ok","db":"up"}}
```

---

## 🔄 Alur Antrean

Setiap tiket antrean mengikuti **state machine** yang ketat, sehingga status tidak bisa melompat sembarangan.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> MENUNGGU: Resepsionis mendaftarkan pasien
    MENUNGGU --> DIPANGGIL: Dokter panggil berikutnya
    MENUNGGU --> DIBATALKAN: Dibatalkan
    DIPANGGIL --> SEDANG_DIPERIKSA: Pasien hadir
    DIPANGGIL --> DILEWATI: Pasien tidak hadir
    DIPANGGIL --> DIBATALKAN: Dibatalkan
    DILEWATI --> DIPANGGIL: Dipanggil ulang
    DILEWATI --> DIBATALKAN: Dibatalkan / dilewati 3x
    SEDANG_DIPERIKSA --> SELESAI: Rekam difinalkan
    SELESAI --> [*]
    DIBATALKAN --> [*]
```

### 📏 Aturan bisnis yang ditegakkan sistem

| Kode | Aturan |
| --- | --- |
| **BR-02** | Nomor antrean = nomor terbesar + 1. Nomor yang dibatalkan **tidak dipakai ulang**. |
| **BR-04** | Satu pasien hanya boleh punya **satu tiket aktif per dokter per hari**. |
| **BR-05** | Urutan panggilan: `MENUNGGU` berdasarkan nomor terkecil, bila habis ambil `DILEWATI` yang paling lama menunggu. |
| **BR-06** | Satu dokter hanya memeriksa **satu pasien dalam satu waktu**. |
| **BR-07** | Pasien yang **dilewati 3 kali** otomatis `DIBATALKAN`. |
| **BR-08** | `SEDANG_DIPERIKSA → SELESAI` **hanya** lewat finalisasi rekam pelayanan. |
| **BR-09** | `SELESAI` dan `DIBATALKAN` adalah status akhir. |

### 🏁 Siklus satu kunjungan

```mermaid
flowchart LR
    A([🧾 Resepsionis<br/>daftar pasien]) --> B[🎫 Tiket antrean<br/>dibuat + dicetak]
    B --> C([🩺 Dokter<br/>panggil berikutnya])
    C --> D{Pasien<br/>hadir?}
    D -- Ya --> E[📝 Isi rekam pelayanan<br/>DRAFT]
    D -- Tidak --> F[⏭️ Dilewati<br/>maks. 3x]
    F --> C
    E --> G[🔒 Finalkan rekam]
    G --> H([✅ Antrean SELESAI])
    H -. koreksi .-> I[➕ Addendum]
```

---

## 🛡️ Keamanan

Keamanan dibangun berlapis, bukan sekadar satu pengecekan di depan.

```mermaid
flowchart TB
    R([Request]) --> M["🧱 Lapis 1: middleware.js<br/>cek sesi JWT + role per prefix rute + cek Origin"]
    M --> H["🧱 Lapis 2: route(roles, fn)<br/>cek ulang sesi + role + akun masih aktif di DB"]
    H --> S["🧱 Lapis 3: service<br/>kepemilikan data (dokter hanya data miliknya)"]
    S --> A[("📜 audit_logs")]
    S --> DB[("🐘 PostgreSQL")]
```

| Perlindungan | Implementasi |
| --- | --- |
| **Hash kata sandi** | `bcryptjs` dengan cost minimal 12 |
| **Sesi** | JWT HS256 (`jose`) di cookie `httpOnly`, `sameSite=lax`, `secure` di produksi |
| **Kunci akun** | Gagal login berulang mengunci akun sementara (`LOGIN_MAX_ATTEMPTS` / `LOGIN_LOCK_MINUTES`) |
| **Rate limit** | Endpoint login dibatasi per IP |
| **Anti user-enumeration** | Pesan error login generik + hash tiruan agar waktu respons seragam |
| **Proteksi CSRF** | Header `Origin` diperiksa pada setiap metode mutasi |
| **Validasi input** | Skema **Zod** yang sama dipakai di form klien dan server |
| **Privasi data** | NIK dimasking, data medis tidak pernah ditulis ke detail audit |
| **Audit trail** | 21 jenis aktivitas dicatat (login, akses ditolak, lihat/ubah/finalkan rekam, dll.) |
| **Konkurensi** | Row lock `FOR UPDATE` + constraint `UNIQUE` + retry otomatis |

---

## 🗂️ Skema Database

```mermaid
erDiagram
    ROLES ||--o{ USERS : memiliki
    USERS ||--o| DOCTORS : "profil dokter"
    SPECIALTIES ||--o{ DOCTORS : "poli"
    DOCTORS ||--o{ SCHEDULES : "jadwal praktik"
    SCHEDULES ||--o{ QUEUE_TICKETS : "antrean"
    PATIENTS ||--o{ VISITS : "kunjungan"
    QUEUE_TICKETS ||--o| VISITS : "1 tiket = 1 kunjungan"
    VISITS ||--o| MEDICAL_RECORDS : "rekam"
    DOCTORS ||--o{ MEDICAL_RECORDS : "menulis"
    DIAGNOSES ||--o{ MEDICAL_RECORDS : "didiagnosis"
    MEDICAL_RECORDS ||--o{ RECORD_ADDENDA : "koreksi"
    DIAGNOSES ||--o{ DIAGNOSIS_MEDICINES : ""
    MEDICINES ||--o{ DIAGNOSIS_MEDICINES : "saran obat"
    USERS ||--o{ AUDIT_LOGS : "aktivitas"
```

<details>
<summary><b>📋 Lihat daftar 14 tabel</b></summary>

| Tabel | Isi |
| --- | --- |
| `roles` | Daftar peran (`ADMIN`, `RESEPSIONIS`, `DOKTER`) |
| `users` | Akun, hash sandi, status aktif, penghitung gagal login, waktu kunci |
| `specialties` | Poli / spesialisasi |
| `doctors` | Profil dokter (terhubung ke `users`), nomor STR simulasi |
| `schedules` | Jadwal praktik: hari, jam mulai/selesai, kuota |
| `patients` | Data pasien, nomor RM, NIK simulasi |
| `queue_tickets` | Tiket antrean per jadwal per tanggal + status + jumlah dilewati |
| `visits` | Kunjungan (pasien ↔ tiket), keluhan utama, petugas pendaftar |
| `medical_records` | Rekam pelayanan: vital sign (JSONB), diagnosis, tindakan, resep, status |
| `record_addenda` | Catatan koreksi untuk rekam yang sudah final |
| `diagnoses` | Master diagnosis (kode + nama) |
| `medicines` | Master obat (bentuk, kategori, dosis lazim) |
| `diagnosis_medicines` | Relasi saran obat per diagnosis |
| `audit_logs` | Jejak aktivitas sensitif |

</details>

---

## 🏗️ Struktur Proyek

```text
klinikfix/
├── .env.example                      # Template konfigurasi environment
│
├── prisma/
│   └── schema.prisma                 # Model Prisma (cermin dari skema SQL)
│
├── src/
│   ├── middleware.js                 # Guard sesi + role + cek Origin (lapis 1)
│   │
│   ├── app/                          # Next.js App Router
│   │   ├── layout.jsx                # Root layout
│   │   ├── page.jsx                  # Redirect ke beranda sesuai role
│   │   ├── globals.css               # Tailwind + gaya cetak tiket antrean
│   │   ├── error.jsx                 # Halaman error global
│   │   ├── not-found.jsx             # Halaman 404
│   │   │
│   │   ├── (auth)/
│   │   │   └── login/page.jsx        # Halaman masuk
│   │   │
│   │   ├── (app)/                    # Area terproteksi (memakai app shell)
│   │   │   ├── layout.jsx
│   │   │   ├── forbidden/page.jsx    # Halaman 403 (dicatat ke audit log)
│   │   │   ├── visits/page.jsx       # Riwayat kunjungan (semua peran)
│   │   │   ├── admin/                # dashboard • users • doctors • schedules • patients • queues
│   │   │   ├── resepsionis/          # dashboard • patients • queues • schedules
│   │   │   └── dokter/               # dashboard • queue • schedules • records/[visitId]
│   │   │
│   │   └── api/                      # REST API (Route Handlers)
│   │       ├── auth/                 # login • logout • me
│   │       ├── users/                # CRUD pengguna          (Admin)
│   │       ├── doctors/              # CRUD dokter            (Admin)
│   │       ├── specialties/          # Poli
│   │       ├── schedules/            # CRUD jadwal praktik
│   │       ├── patients/             # CRUD pasien
│   │       ├── queues/               # daftar • call-next • [id]/[action]
│   │       ├── visits/               # Riwayat kunjungan
│   │       ├── medical-records/      # CRUD • finalize • addenda
│   │       ├── diagnoses/            # Cari diagnosis + [id]/medicines
│   │       ├── medicines/            # Cari obat
│   │       ├── dashboard/summary/    # Agregat dashboard per role
│   │       └── health/               # Health check
│   │
│   ├── components/
│   │   ├── providers.jsx             # React Query + Toast provider
│   │   ├── layout/                   # app-shell.jsx • nav.js (menu per role)
│   │   ├── ui/                       # button • data • dialog • feedback • form • toast
│   │   ├── forms/                    # login-form • patient-form-dialog
│   │   ├── queue/                    # queue-board • create-queue-dialog • ticket-dialog
│   │   ├── dashboard-view.jsx
│   │   ├── users-view.jsx
│   │   ├── doctors-view.jsx
│   │   ├── schedules-view.jsx
│   │   ├── patients-view.jsx
│   │   ├── visits-view.jsx
│   │   ├── record-form.jsx           # Form rekam pelayanan (dokter)
│   │   └── record-readonly.jsx       # Tampilan rekam mode baca
│   │
│   ├── services/                     # Logika bisnis (server-only), dipanggil Route Handler
│   │   ├── auth.service.js
│   │   ├── user.service.js
│   │   ├── doctor.service.js
│   │   ├── schedule.service.js
│   │   ├── patient.service.js
│   │   ├── queue.service.js          # Transaksi + row lock antrean
│   │   ├── visit.service.js
│   │   ├── record.service.js         # Draft • final • addendum
│   │   ├── reference.service.js      # Diagnosis & obat
│   │   └── dashboard.service.js
│   │
│   └── lib/                          # Utilitas lintas lapisan
│       ├── api.js                    # route() wrapper, AppError, penanganan error baku
│       ├── auth.js                   # getSession() + cookie options
│       ├── jwt.js                    # Sign & verify JWT (jose)
│       ├── db.js                     # Singleton PrismaClient
│       ├── audit.js                  # Pencatatan audit log
│       ├── rate-limit.js             # Pembatas laju in-memory
│       ├── queue-state.js            # State machine antrean (fungsi murni)
│       ├── validators.js             # Skema Zod (dipakai klien & server)
│       ├── constants.js              # Role, rute, status, aksi audit
│       ├── dates.js                  # Helper tanggal/jam zona WITA
│       ├── client-api.js             # Fetch wrapper sisi klien
│       └── utils.js                  # cn(), maskNik(), format nomor RM, dll.
│
└── tests/
    ├── unit/                         # validators • queue-state • utils
    └── integration/
        └── queue-concurrency.test.js # 20 pendaftaran paralel → nomor unik & berurutan
```

<details>
<summary><b>📎 File pendukung yang dirujuk kode (siapkan di root repository)</b></summary>

```text
├── package.json                      # dependensi + scripts (dev, build, start, test, test:konkurensi)
├── database/
│   ├── 01_schema.sql                 # Skema SQL (sumber utama)
│   └── 02_seed.sql                   # Data demo
├── next.config.js
├── tailwind.config.js                # termasuk palet warna "primary"
├── postcss.config.js
├── jsconfig.json                     # alias "@/" → "src/"
├── vitest.config.js
├── docker-compose.yml                # opsional (POSTGRES_* di .env)
└── .gitignore                        # pastikan .env tidak ikut ter-commit
```

</details>

---

## 🔌 API Endpoints

Semua respons memakai format baku:

```jsonc
// Sukses
{ "success": true, "data": { /* ... */ } }

// Gagal
{ "success": false, "error": { "code": "QUOTA_FULL", "message": "Kuota dokter hari ini sudah penuh." } }
```

| Grup | Endpoint | Keterangan |
| --- | --- | --- |
| 🔐 Auth | `POST /api/auth/login` • `POST /api/auth/logout` • `GET /api/auth/me` | Masuk, keluar, profil sesi |
| 👤 Users | `GET/POST /api/users` • `PATCH /api/users/:id` | Kelola akun (Admin) |
| 🩺 Dokter | `GET/POST /api/doctors` • `PATCH /api/doctors/:id` • `GET/POST /api/specialties` | Dokter & poli |
| 📅 Jadwal | `GET/POST /api/schedules` • `PATCH /api/schedules/:id` | Jadwal praktik |
| 🧑 Pasien | `GET/POST /api/patients` • `GET/PATCH /api/patients/:id` | Data pasien |
| 🎫 Antrean | `GET/POST /api/queues` • `POST /api/queues/call-next` • `POST /api/queues/:id/:action` | Papan, daftar, panggil, `attend` / `skip` / `cancel` |
| 🗓️ Kunjungan | `GET /api/visits` • `GET /api/visits/:id` | Riwayat kunjungan |
| 📝 Rekam | `GET/POST /api/medical-records` • `PATCH /api/medical-records/:id` • `POST …/:id/finalize` • `POST …/:id/addenda` | Draft, final, koreksi |
| 💊 Referensi | `GET /api/diagnoses` • `GET /api/diagnoses/:id/medicines` • `GET /api/medicines` | Diagnosis & saran obat |
| 📊 Dashboard | `GET /api/dashboard/summary` | KPI & tren 7 hari |
| ❤️ Health | `GET /api/health` | Status aplikasi & database |

<details>
<summary><b>🚦 Kode error yang sering muncul</b></summary>

| Kode | HTTP | Arti |
| --- | :---: | --- |
| `UNAUTHENTICATED` | 401 | Sesi berakhir |
| `FORBIDDEN` | 403 | Peran tidak berhak |
| `ACCOUNT_LOCKED` | 429 | Akun terkunci sementara |
| `QUOTA_FULL` | 409 | Kuota dokter hari ini penuh |
| `DUPLICATE_ACTIVE_TICKET` | 409 | Pasien sudah punya antrean aktif pada dokter yang sama |
| `DOCTOR_NOT_PRACTICING` | 409 | Dokter tidak praktik hari ini |
| `SCHEDULE_PASSED` | 409 | Jam praktik hari ini sudah lewat |
| `DOCTOR_BUSY` | 409 | Dokter sedang memeriksa / memanggil pasien lain |
| `INVALID_TRANSITION` | 409 | Perpindahan status antrean tidak diizinkan |
| `RECORD_FINAL` | 409 | Rekam sudah final, gunakan addendum |
| `SCHEDULE_CONFLICT` | 409 | Jadwal bentrok dengan jadwal lain dokter |
| `VALIDATION_ERROR` | 400 | Input tidak valid (berisi detail per field) |

</details>

---

## 🧪 Pengujian

```bash
# Unit test: validator, state machine antrean, utilitas (tanpa database)
npx vitest run tests/unit

# Uji konkurensi: 20 pendaftaran serentak harus menghasilkan nomor unik & berurutan
npm run dev                    # terminal 1 (database sudah di-seed)
npm run test:konkurensi        # terminal 2
```

Variabel opsional untuk uji konkurensi: `BASE_URL` (default `http://localhost:3000`) dan `DEMO_PASSWORD`.

> ℹ️ Uji konkurensi akan **dilewati** bila tidak ada dokter yang sedang praktik hari ini dengan sisa kuota ≥ 20.

---

## 🎬 Cara Pakai (Alur Demo 5 Menit)

1. **Masuk sebagai Admin** (`admin.demo`): pastikan ada dokter dan jadwal praktik untuk hari ini.
2. **Masuk sebagai Resepsionis** (`resepsionis.demo`): tambah pasien baru lalu buat antrean untuk dokter yang praktik. Cetak tiketnya 🎫.
3. **Masuk sebagai Dokter** (`dokter.umum.demo`): buka **Antrean Saya**, klik **Panggil Berikutnya**, lalu tandai pasien **hadir**.
4. Isi **rekam pelayanan**: keluhan, tanda vital, diagnosis, dan lihat saran obat. Simpan sebagai **draft**.
5. Klik **Finalkan**. Rekam terkunci dan antrean otomatis **Selesai** ✅.
6. Butuh koreksi? Tambahkan **addendum**, rekam final tidak bisa diubah langsung.
7. Kembali ke **Admin** untuk melihat dashboard dan rekam (mode baca, tercatat di audit).

---

## 🤝 Contributing

Kontribusi, laporan bug, dan permintaan fitur sangat diterima.

1. Fork repository ini
2. Buat branch fitur: `git checkout -b feat/fitur-keren`
3. Commit perubahan: `git commit -m "feat: tambah fitur keren"`
4. Push ke branch: `git push origin feat/fitur-keren`
5. Buka **Pull Request**

Sebelum membuka PR, pastikan `npx vitest run tests/unit` lulus dan tidak ada rahasia (`.env`) yang ikut ter-commit.

---

## 📄 License

Tentukan lisensi proyek di sini, misalnya **MIT**, lalu tambahkan berkas `LICENSE` di root repository.

---

## 👨‍💻 Author

**1. Nurhayu Fiantika Gafar (H071251007)
  2. Diva Puspita (H071251011)
  3. Fadhiyah Syafikah Firman (H071251019)
  4. Firah Nuraisyah (H071251053)**

[![GitHub](https://img.shields.io/badge/GitHub-username-181717?style=flat-square&logo=github)](https://github.com/username)

<div align="center">

⭐ Jika proyek ini bermanfaat, beri bintang di repository ini!

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:14b8a6,100:0f766e&height=100&section=footer" width="100%" alt="footer" />

</div>
