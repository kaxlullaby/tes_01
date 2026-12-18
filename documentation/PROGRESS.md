# PROGRESS TracerAlumni

Terakhir diperbarui: 2026-12-18

## Tahap selesai
- **Tahap 1 - Analisis**: PDF dibaca; kebutuhan, asumsi, kriteria penerimaan, pertanyaan wawancara (belum dijalankan), arsitektur, ERD, use case, matriks kepatuhan.
- **Tahap 2 - Prototipe**: backend lengkap (25 endpoint) + frontend enam modul; alur utama diuji end-to-end dengan Playwright (12/12 langkah lulus), screenshot asli di `testing/evidence/prototype/`.

## Kondisi workspace saat dimulai
Sudah ada `database/schema.sql`, `backend/package.json` + lockfile + `.env`, dan prototipe statis `documentation/prototype/` (HTML klik-klik tanpa backend, dari sesi sebelumnya). Skema saya revisi (tambah `archived`, status `archived` pada survei, hapus kolom turunan `wait_months`, hapus `status` undangan). Prototipe statis lama **tidak dipakai** dan belum dihapus.

## Keputusan teknis
- `node:sqlite` bawaan Node (tanpa build native); bcryptjs; JWT HS256 + tabel `revoked_tokens` untuk logout efektif.
- Kuesioner = periode survei (asumsi A1). Daftar lengkap asumsi: `requirements.md`.
- Masa tunggu dihitung saat dibaca dari tanggal (bukan disimpan) agar tidak basi; aturan di `waitingTimeRules.js`.
- Playwright memakai Microsoft Edge (`channel: 'msedge'`) karena Chromium di cache tidak cocok dengan versi paket.

## File utama dibuat/diubah
`backend/src/**`, `frontend/**`, `database/schema.sql`, `testing/ui/prototype-flow.js`, `documentation/**`, `README.md`.

## Hasil pengujian
Prototipe: 12/12 langkah alur utama lulus (`testing/evidence/prototype/hasil-alur-prototipe.txt`). Belum ada pengujian formal K.1/K.2.

## Belum selesai / catatan
- Pengujian formal 20 UI + 12 API, waktu respons 5x GET, Postman collection, Swagger/OpenAPI.
- `PUT /questionnaires/:id` tidak menerima perubahan status (status lewat PATCH) - disengaja.
- Repositori Git diinisialisasi pada Tahap 2; prototipe diberi tag `prototype-v0.1`.

## Berikutnya
Menunggu tinjauan prototipe dari pengguna, lalu Tahap 3-4 (penyempurnaan backend/frontend), Tahap 5 (pengujian), Tahap 6 (finalisasi).
