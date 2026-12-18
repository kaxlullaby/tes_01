const { db } = require('../db/connection');

const SELECT = `
  SELECT i.id, i.survey_id, s.title AS survey_title, s.status AS survey_status, s.start_date, s.end_date,
         i.alumni_id, a.name AS alumni_name, a.nim, c.year AS cohort_year, i.sent_at,
         r.id AS response_id,
         CASE WHEN r.id IS NULL THEN 'terkirim' ELSE 'selesai' END AS status
  FROM invitations i
  JOIN surveys s ON s.id = i.survey_id
  JOIN alumni a ON a.id = i.alumni_id
  JOIN cohorts c ON c.id = a.cohort_id
  LEFT JOIN responses r ON r.survey_id = i.survey_id AND r.alumni_id = i.alumni_id`;

function list({ surveyId, cohortId, status, q, alumniId }) {
  const where = [];
  const params = [];
  if (alumniId) { where.push('i.alumni_id = ?'); params.push(alumniId); where.push("s.status != 'draft'"); }
  if (surveyId) { where.push('i.survey_id = ?'); params.push(surveyId); }
  if (cohortId) { where.push('a.cohort_id = ?'); params.push(cohortId); }
  if (status === 'terkirim') where.push('r.id IS NULL');
  if (status === 'selesai') where.push('r.id IS NOT NULL');
  if (q) { where.push('(a.name LIKE ? OR a.nim LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  return db.prepare(`${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY i.sent_at DESC, i.id DESC`).all(...params);
}

const exists = (surveyId, alumniId) =>
  !!db.prepare('SELECT 1 FROM invitations WHERE survey_id = ? AND alumni_id = ?').get(surveyId, alumniId);

// INSERT OR IGNORE: alumni yang sudah diundang tidak diundang ulang. Mengembalikan jumlah baris baru.
function createMany(surveyId, alumniIds) {
  const stmt = db.prepare('INSERT OR IGNORE INTO invitations (survey_id, alumni_id) VALUES (?,?)');
  let created = 0;
  for (const id of alumniIds) created += Number(stmt.run(surveyId, id).changes);
  return created;
}

module.exports = { list, exists, createMany };
