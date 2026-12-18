# Matriks Kepatuhan terhadap Panduan PDF

Status per **Tahap 2 (prototipe)**. "Terpenuhi" berarti sudah ada kode **dan** sudah dibuktikan dijalankan.
"Dibangun" berarti kode ada tetapi belum diuji formal. Pengujian formal (K.1 dan K.2) dijadwalkan pada Tahap 5.

| Ketentuan PDF | Status | Lokasi kode | Bukti |
|---|---|---|---|
| Frontend dengan Fetch API; status memuat/kosong/hasil/galat | Dibangun, alur utama terbukti | `frontend/js/api.js`, `ui.js`, `pages/*` | `testing/evidence/prototype/` |
| Backend Express; rute, validasi, logika, akses data terpisah | Terpenuhi | `backend/src/{routes,controllers,validators,services,repositories}` | struktur kode |
| Basis data >= 4 tabel, >= 2 relasi | Terpenuhi (8 tabel + `revoked_tokens`) | `database/schema.sql` | `documentation/erd/erd.md` |
| >= 6 modul, >= 2 modul CRUD | Dibangun | Angkatan, Kuesioner (CRUD penuh); Respons, Rekap, Undangan, Masa Tunggu | belum diuji formal |
| >= 12 kombinasi metode + jalur, >= 4 metode HTTP, JSON | Terpenuhi (25 endpoint; GET/POST/PUT/PATCH/DELETE) | `backend/src/routes/index.js` | smoke test API |
| Dua peran dengan hak berbeda; sesi/JWT; login, logout, dashboard | Terpenuhi | `middleware/auth.js`, `authService.js` | alur prototipe langkah 3 dan "akses ditolak" |
| Navigasi responsif | Dibangun | `frontend/css/style.css` | `16-mobile-dashboard.png`, `17-mobile-menu.png` |
| Pencarian, filter, validasi formulir, konfirmasi hapus, notifikasi | Dibangun | `pages/*`, `ui.js` | sebagian pada prototipe |
| Hash kata sandi bcrypt; rahasia di `.env`; `.env.example` | Terpenuhi | `authService.js`, `config/index.js` | kode |
| Pesan galat tidak membuka rincian internal | Dibangun | `middleware/errorHandler.js` | belum diuji formal |
| Aturan modul: cegah dua respons alumni pada periode yang sama | Terpenuhi | `responseService.js` + `UNIQUE (survey_id, alumni_id)` | `10-respons-ganda-ditolak.png`, langkah 7 |
| Transaksi respons + jawaban | Dibangun | `db/connection.js` `transaction()`, `responseService.js` | belum diuji dengan kegagalan sengaja |
| Dokumentasi API OpenAPI/Swagger atau Postman | **Belum** | - | Tahap 6 |
| >= 20 skenario UI dan >= 12 skenario API, waktu respons 5x GET | **Belum** | - | Tahap 5 |
| Berkas pengumpulan (README, struktur folder, arsip ZIP) | Sebagian | `README.md` | Tahap 6 |
| Laporan PDF dan slide | Sengaja ditunda | `report/` | atas permintaan pengguna |
