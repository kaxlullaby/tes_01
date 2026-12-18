# Kebutuhan, Asumsi, dan Kriteria Penerimaan - TracerAlumni (06a)

Sumber utama: `Panduan_WSE_Proyek_Akhir_6_Modul.pdf` (hlm. 2-3, 4, 19-23) dan `PRD.md`.

## Status verifikasi kebutuhan

Kebutuhan di bawah ini **belum diverifikasi ke calon pengguna**. Daftar pertanyaan wawancara disiapkan di bagian akhir.
Hasil wawancara belum ada dan sengaja tidak diisi. Isi bagian "Bukti kebutuhan" pada laporan hanya setelah wawancara nyata dilakukan.

## Aktor

| Aktor | Tujuan |
|---|---|
| Admin Program Studi | Menyiapkan survei, mengundang alumni, memantau partisipasi, mengevaluasi transisi ke dunia kerja. |
| Alumni | Mengisi survei sekali per periode dan melihat riwayat jawabannya. |

## Kebutuhan fungsional (ringkas)

| ID | Kebutuhan | Modul |
|---|---|---|
| F1 | Login, logout, dua peran dengan hak berbeda | pendukung |
| F2 | Kelola angkatan (CRUD, arsip bila berriwayat), hubungkan alumni dengan angkatan | 1 Angkatan |
| F3 | Kelola kuesioner: pertanyaan wajib/opsional, periode, buka/tutup/arsip; perubahan tidak merusak jawaban tersimpan | 2 Kuesioner |
| F4 | Alumni mengisi survei; validasi kelengkapan; tolak respons ganda per periode; tolak di luar periode aktif; riwayat respons sendiri | 3 Respons |
| F5 | Rekap: jumlah alumni, sudah/belum mengisi, persentase partisipasi, per angkatan, per periode, distribusi status pekerjaan | 4 Rekap |
| F6 | Undangan internal per angkatan, status undangan, pantau yang sudah/belum merespons | 5 Undangan Survei |
| F7 | Analisis masa tunggu: rata-rata, distribusi, per angkatan; alumni belum bekerja dipisah, bukan 0 bulan | 6 Analisis Masa Tunggu |

## Kebutuhan nonfungsional

- Keamanan: bcrypt, JWT dengan pencabutan saat logout, otorisasi di backend, validasi masukan, query terparameter, pesan galat tanpa detail internal, rahasia di `.env`.
- Keterulangan: `npm ci`, seed dan reset database satu perintah, berjalan di Windows tanpa server basis data.
- Kegunaan: antarmuka bahasa Indonesia, responsif, status memuat/kosong/berhasil/galat pada setiap daftar.
- Integritas: transaksi untuk penyimpanan respons beserta jawabannya; constraint UNIQUE untuk aturan respons ganda.

## Asumsi (keputusan atas hal yang tidak dijelaskan PDF)

| ID | Asumsi | Alasan |
|---|---|---|
| A1 | "Periode survei" dan "kuesioner" digabung pada tabel `surveys` (satu kuesioner = satu periode dengan tanggal mulai dan selesai). | Paling sederhana; aturan "satu respons per alumni per periode" menjadi `UNIQUE (survey_id, alumni_id)`. |
| A2 | Alumni hanya bisa mengisi survei yang diundangkan kepadanya (403 bila tidak diundang). | Modul 5 menyebut undangan sebagai pintu masuk pengisian. |
| A3 | Status pekerjaan, tempat kerja, dan tanggal mulai kerja pertama selalu ditanyakan sebagai isian tetap; pertanyaan kuesioner bersifat tambahan. | Modul 6 membutuhkan data tersebut pada setiap respons. |
| A4 | Pengisian di luar periode atau saat survei tidak berstatus `open` ditolak dengan 409. | Konflik dengan kondisi data saat ini (PDF: 409). |
| A5 | Pertanyaan tidak dapat diubah setelah ada respons; judul dan periode masih dapat diubah. | Menjaga jawaban tersimpan tetap valid. |
| A6 | Angkatan yang memiliki alumni dianggap berriwayat: tidak bisa dihapus (409), hanya diarsipkan. Kuesioner yang memiliki respons diperlakukan sama. | PDF: "untuk riwayat penting, gunakan pengarsipan". |
| A7 | Aturan masa tunggu: lihat `backend/src/services/waitingTimeRules.js`. Bekerja/wirausaha dengan tanggal mulai dihitung (selisih bulan penuh; sebelum/saat lulus = 0 dan ditampilkan terpisah); mencari kerja, studi lanjut, dan data kosong tidak dihitung. | Menghindari alumni belum bekerja dihitung 0 bulan. |
| A8 | "Belum mengisi" dihitung dari alumni yang diundang pada survei tersebut, bukan seluruh alumni. | Penyebut yang adil bila hanya sebagian angkatan diundang. |

## Kriteria penerimaan per modul

| Modul | Diterima bila |
|---|---|
| 1 Angkatan | Tambah/ubah/arsip/hapus berfungsi; hapus angkatan beralumni ditolak 409; tahun ganda ditolak 409; pencarian dan filter status berfungsi; alumni dapat dihubungkan ke angkatan beserta akunnya. |
| 2 Kuesioner | Buat dengan pertanyaan; ubah; hapus hanya bila tanpa respons; status mengikuti transisi yang sah; pertanyaan terkunci setelah ada respons; survei tanpa pertanyaan tidak bisa dibuka. |
| 3 Respons | Respons valid tersimpan 201; wajib diisi dan tipe divalidasi; respons kedua 409; di luar periode 409; belum diundang 403; alumni tidak dapat melihat respons alumni lain (403). |
| 4 Rekap | Angka berasal dari basis data dan berubah setelah respons baru; per angkatan dan per periode; persentase `null` (bukan 0%) bila belum ada undangan. |
| 5 Undangan | Undangan per angkatan; pengiriman ulang tidak menggandakan; alumni hanya melihat undangannya; status terkirim/selesai sesuai respons. |
| 6 Analisis Masa Tunggu | Hitung bulan penuh; belum bekerja, studi lanjut, dan data kosong terpisah; distribusi dan rata-rata hanya dari yang dihitung. |

## Pertanyaan wawancara (untuk diajukan, belum dijalankan)

**Alumni**
1. Setelah lulus, berapa lama Anda mencari pekerjaan pertama dan bagaimana Anda mengingat tanggal mulainya?
2. Seberapa sering Anda dihubungi untuk survei alumni, dan lewat saluran apa? Apa yang membuat Anda enggan mengisi?
3. Informasi apa yang paling mudah Anda lupakan saat mengisi survei (tempat kerja, tanggal mulai, gaji)?
4. Apakah Anda keberatan bila prodi melihat jawaban per nama? Data mana yang sebaiknya opsional?
5. Seberapa nyaman Anda mengisi survei lewat ponsel dibanding komputer?

**Pihak program studi**
1. Bagaimana tracer study dijalankan sekarang (alat, format, siapa yang mengelola)?
2. Kesulitan apa yang paling sering muncul: tingkat respons rendah, data ganda, rekap manual?
3. Bagaimana Anda mendefinisikan "masa tunggu" untuk alumni yang sudah bekerja sebelum lulus atau belum bekerja?
4. Laporan apa yang dibutuhkan akreditasi: per angkatan, per tahun, per bidang pekerjaan?
5. Siapa yang berhak melihat jawaban per individu dan siapa yang hanya melihat ringkasan?
