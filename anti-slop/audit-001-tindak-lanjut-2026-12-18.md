# Tindak lanjut audit 001 (2026-12-18)

Semua 15 temuan dikerjakan atas persetujuan ("1 sampai 15"). Arah desain: `frontend/DESIGN.md`.
Bukti: `testing/evidence/antislop/` (screenshot dan `hasil-clickthrough.txt`), skrip: `testing/ui/clickthrough.js`.

| No | Status | Perbaikan | Bukti |
|---|---|---|---|
| 1 | Selesai | `DESIGN.md` ditulis: Design Read, dial ENERGY 1 / RHYTHM 2 / MOTION 1, palet, tipografi, motif, alasan tiap keputusan. | `frontend/DESIGN.md` |
| 2 | Selesai | `prefers-reduced-motion` mematikan animasi dan transisi; state `:active` pada tombol dan navigasi. | C37 |
| 3 | Selesai | `cursor:pointer` global untuk select, label, radio, checkbox; `not-allowed` untuk nonaktif; `aria-expanded` dan `aria-controls` pada tombol Menu. | C34, C38 |
| 4 | Selesai | Sidebar tertutup `visibility:hidden` (tidak bisa difokus); Escape, scrim, dan pilihan tautan menutup menu; fokus kembali ke Menu. Dialog: fokus masuk, Tab berputar, Escape menutup, fokus kembali ke pemicu, listener dilepas saat ditutup. | C10, C34, C35, C36 |
| 5 | Selesai | Pada layar sempit atau sentuh, tombol, isian, pilihan, dan tautan menu minimal 44px. | C33 |
| 6 | Selesai | Tabel dashboard alumni dan detail respons dibungkus `.tablewrap`. Pemeriksaan ulang menemukan penyebab sebenarnya: grid `1fr` pada layar sempit melebar mengikuti tabel (404 > 390px); diganti `minmax(0,1fr)`. | C32 |
| 7 | Selesai | Skrip click-through mengoperasikan setiap kontrol (login, 7 tautan navigasi, tambah/ubah/arsip/hapus angkatan, alumni, siklus status kuesioner, undangan, semua filter, detail, dialog, menu mobile, logout, peran alumni) dan mencatat hasilnya satu per satu. | `hasil-clickthrough.txt` (40/40) |
| 8 | Selesai | Judul tab berubah per rute (12 judul berbeda); landmark `header`, `nav`, `main`, `footer`, `aside`. | C39 |
| 9 | Selesai | Label **Data simulasi** permanen di header, catatan di footer dan halaman login. | C39 |
| 10 | Selesai | Serif (Cambria dan cadangan) untuk judul dan angka, sans sistem untuk isi; alasan tertulis di `DESIGN.md`. | `DESIGN.md` |
| 11 | Selesai | Satu aksen terakota (tombol utama, angka fokus, penanda halaman aktif). Batang grafik, progres, dan tombol sekunder memakai tinta. | `DESIGN.md`, screenshot |
| 12 | Selesai | Identitas kertas, serif, dan ruang: kertas krem, huruf serif, radius 2px, lencana persegi. Setelah umpan balik "terlalu banyak garis", pemisah diganti perbedaan warna latar dan jarak; garis hanya tersisa antarbaris tabel dan tepi isian formulir. | screenshot |
| 13 | Selesai | Dashboard prodi: kalimat pembuka (sisa hari dan jumlah belum mengisi), daftar "Perlu tindakan" dari data nyata, lalu angka dan tabel. | C04, C05 |
| 14 | Selesai | Komposisi berbeda per jenis halaman: tabel penuh lebar, formulir dua kolom, pengisian satu kolom sempit, dashboard asimetris, login dua kolom. | screenshot |
| 15 | Selesai | Navigasi dikelompokkan Persiapan dan Hasil, tanpa nomor, `aria-current` pada halaman aktif. Catatan: sidebar tidak punya mode ciut, jadi bagian "penanda bertahan saat ciut" tidak berlaku. | C06 |

## Temuan baru selama pengerjaan (ikut diperbaiki)

- Tombol Menu tampil di desktop (aturan `.btn` menimpa `display:none`).
- Header kolom angka rata kiri sementara angkanya rata kanan (spesifisitas CSS).
- Latar sidebar berhenti di tengah halaman panjang.
- Toast menutupi tombol Keluar; dipindah ke kanan bawah.
- Pesan "Wajib diisi" bertahan setelah kolom diperbaiki; kini hilang saat pengguna mengetik.
- Dialog lama tidak melepas listener Escape bila ditutup dengan cara lain.

## Delivery Gate (ringkas, dengan bukti)

- R-02 LULUS: tidak ada em dash di berkas `frontend/` (grep kosong).
- R-03 LULUS: tanpa overflow pada 8 halaman di 390px, target sentuh >= 44px (C32, C33).
- R-25 LULUS: 19 pasangan teks dihitung dengan rumus WCAG, seluruhnya di atas 4,5:1 (terendah 5,69:1, redaman di sidebar); angka fokus aksen 6,11:1 (syarat teks besar 3:1). Garis tepi isian awalnya 2,64:1 (di bawah 3:1 untuk komponen UI), dinaikkan menjadi 4,16:1 (`--field:#857a64`).
- R-26/R-35 LULUS: click-through 40 pemeriksaan, 0 galat konsol (C40).
- R-27 LULUS: setiap daftar punya keadaan memuat, kosong, dan galat (terlihat pada C08, C23, C24).
- R-32/R-39 LULUS: C34 sampai C39.
- R-17/R-18/R-36/R-38 LULUS: tidak ada statistik, testimoni, atau klaim karangan; seluruh data berlabel simulasi.
- R-37 LULUS: `DESIGN.md` ada, dial dideklarasikan.
- R-40: tidak berlaku (tanpa gambar, video, atau skrip pihak ketiga); tidak ada angka performa yang dilaporkan.

## Belum diverifikasi / keterbatasan

- Kontras dihitung dengan skrip rumus WCAG pada pasangan warna yang didefinisikan di CSS, bukan diukur dari piksel hasil render dengan alat audit. Pengukuran dengan alat dijadwalkan pada Tahap 5.
- Hanya diuji di Microsoft Edge (Chromium). Firefox dan Safari belum dicoba.
- Tabel lebar di ponsel digulir horizontal di dalam kontainer; kolom aksi paling kanan perlu digeser.

## Revisi berdasarkan umpan balik pengguna

"Terlalu banyak garis": garis ganda header dan judul halaman, garis tebal pembuka bagian, pembatas antarkolom angka, garis sidebar dan footer, garis tepi lencana, peringatan, dan kartu pertanyaan, serta penanda samping pada menu aktif dihapus. Tombol aksi di tabel menjadi teks bergaris bawah (bukan kotak). Click-through diulang: 40/40 lulus.
