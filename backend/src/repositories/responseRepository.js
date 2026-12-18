const { db } = require('../db/connection');

const SELECT = `
  SELECT r.id, r.survey_id, s.title AS survey_title, r.alumni_id, a.name AS alumni_name, a.nim,
         a.graduation_date, a.cohort_id, c.year AS cohort_year,
         r.employment_status, r.employer, r.job_start_date, r.submitted_at
  FROM responses r
  JOIN surveys s ON s.id = r.survey_id
  JOIN alumni a ON a.id = r.alumni_id
  JOIN cohorts c ON c.id = a.cohort_id`;

function list({ surveyId, cohortId, status, q, alumniId }) {
  const where = [];
  const params = [];
  if (alumniId) { where.push('r.alumni_id = ?'); params.push(alumniId); }
  if (surveyId) { where.push('r.survey_id = ?'); params.push(surveyId); }
  if (cohortId) { where.push('a.cohort_id = ?'); params.push(cohortId); }
  if (status) { where.push('r.employment_status = ?'); params.push(status); }
  if (q) { where.push('(a.name LIKE ? OR a.nim LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  return db.prepare(`${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY r.submitted_at DESC, r.id DESC`).all(...params);
}

const findById = (id) => db.prepare(`${SELECT} WHERE r.id = ?`).get(id);

const exists = (surveyId, alumniId) =>
  !!db.prepare('SELECT 1 FROM responses WHERE survey_id = ? AND alumni_id = ?').get(surveyId, alumniId);

const answersOf = (responseId) =>
  db.prepare(`SELECT q.id AS question_id, q.text AS question_text, q.type, an.value
              FROM answers an JOIN questions q ON q.id = an.question_id
              WHERE an.response_id = ? ORDER BY q.position, q.id`).all(responseId);

// Simpan respons dan seluruh jawabannya. Dipanggil di dalam transaksi oleh service.
function insert({ surveyId, alumniId, employmentStatus, employer, jobStartDate, answers }) {
  const id = Number(db.prepare(
    'INSERT INTO responses (survey_id, alumni_id, employment_status, employer, job_start_date) VALUES (?,?,?,?,?)')
    .run(surveyId, alumniId, employmentStatus, employer, jobStartDate).lastInsertRowid);
  const stmt = db.prepare('INSERT INTO answers (response_id, question_id, value) VALUES (?,?,?)');
  for (const a of answers) stmt.run(id, a.questionId, a.value);
  return id;
}

module.exports = { list, findById, exists, answersOf, insert };
