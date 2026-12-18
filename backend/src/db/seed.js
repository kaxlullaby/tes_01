// Data simulasi TracerAlumni. Seluruh nama dan NIM fiktif; tidak ada identitas asli.
// Pemakaian: npm run seed (isi bila kosong) | npm run reset-db (hapus semua data lalu isi ulang)
const bcrypt = require('bcryptjs');
const { db, transaction } = require('./connection');

const PRODI_PASSWORD = 'Prodi123!';
const ALUMNI_PASSWORD = 'Alumni123!';

const TABLES = ['answers', 'responses', 'invitations', 'questions', 'surveys', 'alumni', 'cohorts', 'revoked_tokens', 'users'];

const NAMES = ['Nadia Putri', 'Rizky Maulana', 'Siti Aisyah', 'Fajar Ramadhan', 'Dewi Lestari', 'Ahmad Fauzi', 'Putri Amelia', 'Budi Santoso',
  'Rina Marlina', 'Yusuf Hidayat', 'Anisa Rahma', 'Dimas Prakoso', 'Laila Fitriani', 'Hendra Wijaya', 'Maya Sari', 'Rahmat Hakim',
  'Indah Permata', 'Galih Pratama', 'Nurul Hidayah', 'Eko Saputra', 'Fitri Handayani', 'Irfan Nugroho', 'Citra Dewanti', 'Andika Putra',
  'Salsabila Zahra', 'Bayu Aji', 'Mira Oktaviani', 'Taufik Hidayat', 'Rosalia Dewi', 'Yoga Permana', 'Hana Safitri', 'Reza Pahlevi', 'Wulan Sari', 'Arif Rahman'];

const EMPLOYERS = ['PT Banua Digital', 'CV Kayuh Teknologi', 'Bank Daerah Kalsel', 'Dinas Kominfo Banjarmasin', 'PT Sungai Data', 'Startup Pasar Terapung', 'SMK Negeri 1 Banjarmasin'];

// Pembangkit angka acak deterministik agar hasil seed selalu sama.
function rng(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

const pad = (n) => String(n).padStart(2, '0');
function addMonths(dateStr, months, day) {
  const [y, m] = dateStr.split('-').map(Number);
  const total = (y * 12 + (m - 1)) + months;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}-${pad(day)}`;
}

const QUESTIONS = [
  { text: 'Seberapa relevan ilmu yang dipelajari di prodi dengan pekerjaan Anda saat ini?', type: 'scale', options: null, required: 1 },
  { text: 'Seberapa puas Anda dengan bekal kompetensi dari prodi?', type: 'scale', options: null, required: 1 },
  { text: 'Bagaimana Anda memperoleh pekerjaan pertama?', type: 'choice', options: ['Lowongan daring', 'Relasi / alumni', 'Magang', 'Wirausaha sendiri', 'Lainnya'], required: 1 },
  { text: 'Apa saran Anda untuk pengembangan prodi?', type: 'text', options: null, required: 0 },
];

function resetTables() {
  db.exec('PRAGMA foreign_keys = OFF');
  for (const t of TABLES) db.exec(`DELETE FROM ${t}`);
  db.exec("DELETE FROM sqlite_sequence");
  db.exec('PRAGMA foreign_keys = ON');
}

function seed() {
  const rand = rng(2026);
  const prodiHash = bcrypt.hashSync(PRODI_PASSWORD, 10);
  const alumniHash = bcrypt.hashSync(ALUMNI_PASSWORD, 10);

  transaction(() => {
    const addUser = db.prepare('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)');
    addUser.run('Admin Program Studi', 'prodi@kampus.test', prodiHash, 'prodi');

    const cohortDefs = [[2019, 8], [2020, 8], [2021, 8], [2022, 8], [2023, 3]];
    const addCohort = db.prepare('INSERT INTO cohorts (year,name,note) VALUES (?,?,?)');
    const addAlumni = db.prepare('INSERT INTO alumni (user_id,cohort_id,nim,name,graduation_date) VALUES (?,?,?,?,?)');
    const alumni = [];
    let n = 0;
    for (const [year, count] of cohortDefs) {
      const cohortId = Number(addCohort.run(year, `Angkatan ${year}`, `Lulusan tahun ${year}`).lastInsertRowid);
      for (let i = 0; i < count; i++) {
        const name = NAMES[n % NAMES.length];
        // Alumni pertama angkatan 2022 dan 2021 adalah akun demo.
        const email = n === 24 ? 'alumni@kampus.test' : n === 16 ? 'alumni2@kampus.test' : `alumni${pad(n + 1)}@kampus.test`;
        const userId = Number(addUser.run(name, email, alumniHash, 'alumni').lastInsertRowid);
        const grad = `${year}-${pad(7 + (i % 3))}-${pad(10 + i)}`;
        const nim = `${String(year).slice(2)}0104${String(1000 + n).slice(1)}${pad(i)}`.padEnd(12, '0').slice(0, 12);
        const alumniId = Number(addAlumni.run(userId, cohortId, nim, name, grad).lastInsertRowid);
        alumni.push({ id: alumniId, cohortYear: year, grad, index: i });
        n++;
      }
    }

    const addSurvey = db.prepare('INSERT INTO surveys (title,description,start_date,end_date,status) VALUES (?,?,?,?,?)');
    const addQuestion = db.prepare('INSERT INTO questions (survey_id,text,type,options,required,position) VALUES (?,?,?,?,?,?)');
    const addInvite = db.prepare('INSERT INTO invitations (survey_id,alumni_id) VALUES (?,?)');
    const addResponse = db.prepare('INSERT INTO responses (survey_id,alumni_id,employment_status,employer,job_start_date) VALUES (?,?,?,?,?)');
    const addAnswer = db.prepare('INSERT INTO answers (response_id,question_id,value) VALUES (?,?,?)');

    const surveys = [
      { title: 'Tracer Study 2025', desc: 'Survei alumni periode 2025.', start: '2025-12-01', end: '2026-01-31', status: 'closed', invite: [2019, 2020, 2021], fillRate: 0.75 },
      { title: 'Tracer Study 2026', desc: 'Survei alumni periode 2026. Mohon diisi sebelum 31 Januari 2027.', start: '2026-12-01', end: '2027-01-31', status: 'open', invite: [2019, 2020, 2021, 2022], fillRate: 0.5 },
    ];

    for (const s of surveys) {
      const surveyId = Number(addSurvey.run(s.title, s.desc, s.start, s.end, s.status).lastInsertRowid);
      const qIds = QUESTIONS.map((q, i) =>
        Number(addQuestion.run(surveyId, q.text, q.type, q.options ? JSON.stringify(q.options) : null, q.required, i + 1).lastInsertRowid));

      for (const a of alumni.filter((x) => s.invite.includes(x.cohortYear))) {
        addInvite.run(surveyId, a.id);
        // Akun demo alumni@kampus.test dibiarkan belum mengisi agar alur dapat didemokan.
        const isDemo = a.cohortYear === 2022 && a.index === 0;
        if (isDemo || rand() > s.fillRate) continue;

        const roll = rand();
        let status = 'bekerja', job = null, employer = null;
        if (roll < 0.62) { status = 'bekerja'; job = addMonths(a.grad, Math.floor(rand() * 9) - 1, 5 + Math.floor(rand() * 20)); employer = EMPLOYERS[Math.floor(rand() * EMPLOYERS.length)]; }
        else if (roll < 0.76) { status = 'wirausaha'; job = addMonths(a.grad, 2 + Math.floor(rand() * 10), 15); employer = 'Usaha mandiri'; }
        else if (roll < 0.86) { status = 'studi_lanjut'; employer = 'Program magister'; }
        else if (roll < 0.94) { status = 'mencari_kerja'; }
        else { status = 'bekerja'; employer = EMPLOYERS[0]; } // bekerja, tanggal mulai tidak diisi
        if (job && job > '2026-12-18') job = '2026-12-01';
        const rid = Number(addResponse.run(surveyId, a.id, status, employer, job).lastInsertRowid);
        addAnswer.run(rid, qIds[0], String(3 + Math.floor(rand() * 3)));
        addAnswer.run(rid, qIds[1], String(3 + Math.floor(rand() * 3)));
        addAnswer.run(rid, qIds[2], QUESTIONS[2].options[Math.floor(rand() * 4)]);
        if (rand() > 0.5) addAnswer.run(rid, qIds[3], 'Perbanyak praktik industri dan kelas proyek.');
      }
    }
  });
}

function seedIfEmpty() {
  if (db.prepare('SELECT COUNT(*) n FROM users').get().n === 0) { seed(); return true; }
  return false;
}

module.exports = { seed, seedIfEmpty, resetTables, PRODI_PASSWORD, ALUMNI_PASSWORD };

if (require.main === module) {
  if (process.argv.includes('--reset')) { resetTables(); seed(); console.log('Database direset dan diisi data simulasi.'); }
  else console.log(seedIfEmpty() ? 'Data simulasi dimasukkan.' : 'Database sudah berisi data. Gunakan npm run reset-db untuk mengulang dari awal.');
  console.log('Akun prodi : prodi@kampus.test / ' + PRODI_PASSWORD);
  console.log('Akun alumni: alumni@kampus.test / ' + ALUMNI_PASSWORD);
}
