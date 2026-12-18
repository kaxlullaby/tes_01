# Use Case TracerAlumni

```mermaid
flowchart LR
  P([Admin Program Studi])
  A([Alumni])
  subgraph TracerAlumni
    UC0(Login / Logout)
    UC1(Kelola angkatan dan alumni)
    UC2(Kelola kuesioner dan periode)
    UC3(Buka / tutup / arsipkan survei)
    UC4(Kirim undangan per angkatan)
    UC5(Lihat respons alumni)
    UC6(Lihat rekap partisipasi)
    UC7(Lihat analisis masa tunggu)
    UC8(Lihat undangan saya)
    UC9(Isi dan kirim survei)
    UC10(Lihat riwayat respons sendiri)
  end
  P --- UC0 & UC1 & UC2 & UC3 & UC4 & UC5 & UC6 & UC7
  A --- UC0 & UC8 & UC9 & UC10
```

## Hak akses per peran

| Fungsi | Prodi | Alumni |
|---|:-:|:-:|
| Angkatan dan data alumni (CRUD, arsip) | ya | tidak |
| Kuesioner (CRUD, status) | ya | hanya membaca yang diundangkan kepadanya |
| Undangan: buat | ya | tidak |
| Undangan: lihat | semua | milik sendiri |
| Respons: kirim | tidak | ya (identitas dari token) |
| Respons: lihat | semua | milik sendiri (milik orang lain: 403) |
| Rekap dan analisis masa tunggu | ya | tidak |
| Dashboard | ringkasan partisipasi | survei menunggu + jumlah respons |
