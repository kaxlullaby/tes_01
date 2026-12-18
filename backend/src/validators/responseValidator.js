const { assertValid, requireBody, str, isValidDate, isObject } = require('./common');
const { today } = require('../utils/dates');

const STATUSES = ['bekerja', 'wirausaha', 'studi_lanjut', 'mencari_kerja'];

// Validasi bentuk isian + kecocokan jawaban dengan pertanyaan survei.
function validateResponse(body, questions) {
  requireBody(body);
  const errors = {};
  const surveyId = Number(body.survey_id);
  const status = body.employment_status;
  const employer = str(body.employer);
  let jobStartDate = str(body.job_start_date);

  if (!Number.isInteger(surveyId) || surveyId < 1) errors.survey_id = 'Survei wajib dipilih';
  if (!STATUSES.includes(status)) errors.employment_status = 'Status pekerjaan wajib dipilih';
  if (employer.length > 150) errors.employer = 'Tempat kerja maksimal 150 karakter';

  const working = status === 'bekerja' || status === 'wirausaha';
  if (working && jobStartDate) {
    if (!isValidDate(jobStartDate)) errors.job_start_date = 'Tanggal mulai kerja harus berformat YYYY-MM-DD';
    else if (jobStartDate > today()) errors.job_start_date = 'Tanggal mulai kerja tidak boleh di masa depan';
  }
  // Alumni yang belum bekerja / studi lanjut tidak punya "pekerjaan pertama"; kosongkan agar tidak salah dihitung.
  if (!working) jobStartDate = '';

  const answerList = Array.isArray(body.answers) ? body.answers : [];
  if (body.answers !== undefined && !Array.isArray(body.answers)) errors.answers = 'Jawaban harus berupa daftar';

  const byQuestion = new Map();
  for (const a of answerList) {
    if (!isObject(a) || !Number.isInteger(Number(a.question_id))) { errors.answers = 'Format jawaban tidak valid'; continue; }
    const qid = Number(a.question_id);
    if (byQuestion.has(qid)) { errors.answers = 'Satu pertanyaan hanya boleh dijawab satu kali'; continue; }
    byQuestion.set(qid, a.value);
  }

  const answers = [];
  if (questions) {
    for (const qid of byQuestion.keys()) {
      if (!questions.some((q) => q.id === qid)) errors.answers = 'Ada jawaban untuk pertanyaan yang bukan bagian survei ini';
    }
    for (const q of questions) {
      const key = `question_${q.id}`;
      const raw = byQuestion.get(q.id);
      const value = raw === undefined || raw === null ? '' : String(raw).trim();
      if (value === '') {
        if (q.required) errors[key] = 'Pertanyaan ini wajib dijawab';
        continue;
      }
      if (q.type === 'scale' && !/^[1-5]$/.test(value)) errors[key] = 'Pilih nilai 1 sampai 5';
      else if (q.type === 'choice' && !q.options.includes(value)) errors[key] = 'Pilihan tidak tersedia';
      else if (q.type === 'text' && value.length > 1000) errors[key] = 'Jawaban maksimal 1000 karakter';
      else answers.push({ questionId: q.id, value });
    }
  }
  assertValid(errors);
  return { surveyId, employmentStatus: status, employer: employer || null, jobStartDate: jobStartDate || null, answers };
}

module.exports = { validateResponse };
