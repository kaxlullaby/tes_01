# Arsitektur Sistem TracerAlumni

```mermaid
flowchart LR
  B[Browser<br/>HTML + CSS + JS modul ES<br/>Fetch API] -- "HTTP JSON + Bearer JWT" --> R
  subgraph S[Backend Node.js - Express 5]
    R[Routes] --> M[Middleware<br/>authenticate, requireRole]
    M --> C[Controllers]
    C --> V[Validators]
    C --> SV[Services<br/>aturan bisnis, transaksi]
    SV --> RP[Repositories<br/>query SQL terparameter]
  end
  RP --> DB[(SQLite<br/>node:sqlite)]
```

## Pembagian tanggung jawab

| Lapisan | Folder | Tugas |
|---|---|---|
| Routes | `backend/src/routes` | Memetakan metode + jalur ke controller dan menetapkan peran yang boleh mengakses. |
| Middleware | `backend/src/middleware` | Verifikasi JWT, cek token dicabut (logout), otorisasi peran, penanganan galat terpusat. |
| Controllers | `backend/src/controllers` | Membaca request, memanggil validator dan service, membentuk respons JSON. |
| Validators | `backend/src/validators` | Validasi bentuk dan nilai masukan (400 + pesan per kolom). |
| Services | `backend/src/services` | Aturan bisnis: respons ganda, periode aktif, undangan, status survei, transaksi, masa tunggu. |
| Repositories | `backend/src/repositories` | Satu-satunya lapisan yang menjalankan SQL. Semua query memakai parameter terikat. |
| Frontend | `frontend/js` | Halaman per modul. Hanya berbicara dengan `/api` lewat `api.js`. |

## Alur satu permintaan: alumni mengirim respons

1. Tombol "Kirim jawaban" memanggil `POST /api/responses` (Fetch) dengan header `Authorization: Bearer <JWT>`.
2. `authenticate` memverifikasi tanda tangan JWT, memastikan `jti` belum dicabut, dan memuat akun dari basis data.
3. `requireRole('alumni')` menolak peran lain dengan 403.
4. `responseService.submit` mengambil identitas alumni dari token (bukan dari body), lalu memeriksa survei ada, berstatus `open`, tanggal hari ini dalam periode, dan alumni diundang.
5. Dalam satu transaksi: cek respons ganda, simpan `responses` dan seluruh `answers`. `UNIQUE (survey_id, alumni_id)` menjadi pengaman terakhir di basis data.
6. Respons ganda menghasilkan 409; galat apa pun membatalkan seluruh transaksi.

## Keputusan teknis

- **SQLite lewat `node:sqlite` bawaan Node**: tanpa kompilasi native dan tanpa server basis data, sehingga instalasi di Windows sederhana.
- **JWT + daftar token dicabut**: logout memasukkan `jti` ke tabel `revoked_tokens`, sehingga token yang sudah logout tidak bisa dipakai lagi.
- **bcryptjs**: implementasi bcrypt murni JavaScript, tidak perlu build native.
- **Frontend dilayani Express dari folder `frontend/`**: satu port, tanpa konfigurasi CORS saat demo.
- **Kuesioner = periode survei**: satu entitas `surveys` dengan tanggal mulai dan selesai (asumsi A1 di `requirements.md`).
