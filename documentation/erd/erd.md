# ERD TracerAlumni

```mermaid
erDiagram
  users ||--o| alumni : "akun alumni"
  cohorts ||--o{ alumni : "memiliki"
  surveys ||--o{ questions : "berisi"
  surveys ||--o{ invitations : "diundangkan"
  alumni ||--o{ invitations : "menerima"
  surveys ||--o{ responses : "dijawab"
  alumni ||--o{ responses : "mengirim"
  responses ||--o{ answers : "berisi"
  questions ||--o{ answers : "dijawab"

  users { int id PK
    text email UK
    text password_hash
    text role "prodi | alumni" }
  cohorts { int id PK
    int year UK
    text name
    int archived }
  alumni { int id PK
    int user_id FK_UK
    int cohort_id FK
    text nim UK
    date graduation_date }
  surveys { int id PK
    text title
    date start_date
    date end_date
    text status "draft | open | closed | archived" }
  questions { int id PK
    int survey_id FK
    text type "scale | choice | text"
    int required }
  invitations { int id PK
    int survey_id FK
    int alumni_id FK }
  responses { int id PK
    int survey_id FK
    int alumni_id FK
    text employment_status
    date job_start_date }
  answers { int id PK
    int response_id FK
    int question_id FK
    text value }
  revoked_tokens { text jti PK
    int expires_at }
```

## Constraint penting

| Constraint | Tujuan |
|---|---|
| `responses UNIQUE (survey_id, alumni_id)` | Mencegah dua respons alumni pada periode yang sama (aturan kritis). |
| `invitations UNIQUE (survey_id, alumni_id)` | Satu undangan per alumni per survei. |
| `answers UNIQUE (response_id, question_id)` | Satu jawaban per pertanyaan. |
| `cohorts.year UNIQUE`, `alumni.nim UNIQUE`, `users.email UNIQUE` | Mencegah duplikasi data master. |
| `surveys CHECK (end_date >= start_date)` | Periode tidak terbalik. |
| Kunci asing + `PRAGMA foreign_keys = ON` | Integritas relasi; angkatan/survei berriwayat tidak dapat dihapus begitu saja. |

Skema lengkap: `database/schema.sql`.
