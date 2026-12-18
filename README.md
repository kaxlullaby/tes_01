# TracerAlumni

Sistem informasi survei alumni berbasis web service (Proyek Akhir Web Service Engineering, proyek 06a).
Alumni mengisi survei kondisi setelah lulus; program studi mengelola survei, mengundang alumni, dan melihat hasil per angkatan beserta analisis masa tunggu kerja.

> **Status: prototipe (Tahap 2).** Satu alur utama berfungsi dari antarmuka sampai basis data. Produk akhir, dokumentasi Swagger, dan pengujian lengkap menyusul.

## Teknologi

Node.js 22.13+ (diuji pada v24) - Express 5 - SQLite (`node:sqlite` bawaan Node) - JWT + bcryptjs - HTML/CSS/JavaScript tanpa framework - Playwright untuk uji antarmuka.

## Menjalankan (Windows)

```powershell
cd backend
npm install               # atau: npm ci
copy .env.example .env    # lalu ganti JWT_SECRET dengan teks acak minimal 32 karakter
npm run reset-db          # membuat tabel dan mengisi data simulasi
npm start
```

Buka **http://localhost:3000**. Frontend dilayani oleh backend yang sama (satu port).

## Akun simulasi (data fiktif)

| Peran | Email | Kata sandi |
|---|---|---|
| Admin Program Studi | `prodi@kampus.test` | `Prodi123!` |
| Alumni (Angkatan 2022, belum mengisi) | `alumni@kampus.test` | `Alumni123!` |
| Alumni lain (Angkatan 2021) | `alumni2@kampus.test` | `Alumni123!` |

Kembalikan database ke kondisi awal kapan saja: `npm run reset-db` (jalankan di folder `backend`).

## Demonstrasi alur utama

1. Login sebagai prodi, buka **Kuesioner > Buat kuesioner**, isi periode dan pertanyaan, simpan, lalu **Buka survei**.
2. Buka **Undangan Survei**, pilih kuesioner dan **Angkatan 2022**, kirim undangan.
3. Keluar, login sebagai `alumni@kampus.test`; survei muncul di dashboard. Isi dan kirim.
4. Kirim lagi (misalnya dari tab kedua yang dibuka sebelum pengiriman pertama): ditolak **409**.
5. Login ulang sebagai prodi: **Respons**, **Rekap**, dan **Analisis Masa Tunggu** menampilkan data baru.

Alur ini dapat dijalankan otomatis: dengan server berjalan dan database segar, `cd testing/ui && npm install && node prototype-flow.js`.
Screenshot dan hasilnya tersimpan di `testing/evidence/prototype/`.

## Struktur

```
backend/        API Express (routes, controllers, validators, services, repositories, middleware)
frontend/       Antarmuka (index.html, css, js/pages)
database/       schema.sql
documentation/  requirements, arsitektur, ERD, use case, matriks kepatuhan, PROGRESS.md
testing/        ui (Playwright), evidence (screenshot dan hasil)
report/         dikosongkan: laporan dan slide dikerjakan belakangan
```

## Dokumentasi

- `documentation/requirements.md` - kebutuhan, asumsi, kriteria penerimaan, pertanyaan wawancara
- `documentation/architecture/architecture.md`, `use-case.md`, `documentation/erd/erd.md`
- `documentation/compliance-matrix.md` - kepatuhan terhadap PDF (jujur per tahap)
- `documentation/PROGRESS.md` - progres dan keputusan

## Sumber kode dan penggunaan AI

Kode ditulis dengan bantuan asisten AI (Claude) berdasarkan PRD dan panduan dosen, lalu dijalankan dan diperiksa. Bagian ini akan dilengkapi pada pernyataan penggunaan AI di laporan akhir.

## Keterbatasan saat ini

Belum ada dokumentasi Swagger, pengujian otomatis API, dan uji instalasi dari salinan bersih. Undangan hanya internal (tanpa email). Semua data bersifat simulasi.
