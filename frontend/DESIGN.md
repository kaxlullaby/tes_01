# DESIGN.md - TracerAlumni

Design Read: sistem informasi akademik untuk staf prodi (membaca tabel dan angka setiap hari) dan alumni (mengisi satu formulir sekali), bergaya **lembar data cetak** (buku induk, transkrip), dial **ENERGY 1 / RHYTHM 2 / MOTION 1**.

Dial dipilih dari konteksnya: alat kerja institusi, dibuka untuk membaca dan memutuskan, bukan untuk dipamerkan. ENERGY 1 karena isinya yang harus menonjol. RHYTHM 2 karena halaman daftar, formulir, dan ringkasan memang berbeda bentuk, tetapi tetap satu keluarga. MOTION 1 karena hanya umpan balik hover/fokus dan transisi menu mobile.

## Identitas (motif yang diulang)

**Kertas, serif, dan ruang.** Identitas dibawa oleh warna kertas hangat, huruf serif untuk judul dan angka besar, dan jarak yang lapang antarbagian. Pemisah memakai **perbedaan warna latar dan jarak, bukan garis**: sidebar berlatar lebih gelap dari halaman, bagian dipisah ruang kosong, angka statistik berdiri tanpa kotak. Satu-satunya garis yang tersisa adalah garis tipis antarbaris tabel (untuk menelusuri baris) dan garis tepi isian formulir (batas komponen, kontras minimal 3:1).

## Warna (2 inti + 1 aksen)

| Peran | Nilai | Alasan |
|---|---|---|
| Kertas | `#f5f0e6` (latar), `#fffdf7` (permukaan isian) | Hangat dan tidak menyilaukan untuk membaca lama; membedakan dari putih-abu bawaan. |
| Tinta | `#1e1a15` | Teks, batang grafik, tombol sekunder. Kontras tertinggi. |
| **Aksen** | `#9c3a12` (terakota) | Satu-satunya warna: tombol aksi utama, angka fokus pada dashboard, penanda halaman aktif. Dipakai hanya pada momen keputusan. |
| Status | hijau, kuning, merah, biru tua redup | Bukan palet; hanya menandai status nyata (dibuka, ditutup, galat, info). |

Grafik batang memakai tinta, bukan aksen, agar aksen tetap bermakna.

## Tipografi

- **Judul, angka statistik, wordmark: serif** (`Cambria`, `Iowan Old Style`, `Palatino Linotype`, `Georgia`). Alasan: evokasi dokumen akademik tercetak; Cambria punya angka lining yang rapi untuk statistik. Semua font sistem, jadi tanpa unduhan dan tanpa risiko gagal memuat.
- **Isi, tabel, formulir: sans sistem** (`Segoe UI`, `system-ui`). Alasan: keterbacaan di ukuran kecil pada tabel padat dan bidang isian.
- Angka memakai `tabular-nums` agar kolom lurus.
- Tidak ada huruf kapital berjarak lebar dan tidak ada monospace.

## Bentuk

- Radius kecil dan seragam (2px) untuk tombol, isian, dan lencana; modal 3px. Lencana status berbentuk persegi kecil, bukan kapsul.
- Tidak ada gradien, kaca buram, atau glow. Bayangan hanya pada modal dan toast sebagai penanda lapisan di atas halaman.

## Komposisi per jenis halaman

- Daftar (angkatan, kuesioner, undangan, respons): toolbar lalu tabel penuh lebar, tanpa kartu.
- Formulir (kuesioner): dua kolom, metadata di kiri dan pertanyaan di kanan.
- Pengisian survei: satu kolom sempit (maks 720px) agar nyaman dibaca.
- Dashboard prodi: kalimat pembuka yang menyatakan hal paling mendesak, daftar tindakan, lalu angka dan tabel per angkatan. Keputusan didahulukan, angka menyusul.
- Login: dua kolom (identitas di kiri, formulir di kanan), menumpuk di ponsel.

## Navigasi

Dikelompokkan menurut alur kerja prodi: **Persiapan** (Angkatan, Kuesioner, Undangan Survei) lalu **Hasil** (Respons, Rekap, Analisis Masa Tunggu). Tanpa nomor; urutan modul PDF tidak relevan bagi pengguna. Halaman aktif ditandai latar terang, huruf tebal berwarna aksen gelap, dan `aria-current`.

## Konten

Seluruh data adalah simulasi (ketentuan PDF). Label **Data simulasi** tampil permanen di header, dan catatan serupa di footer.
