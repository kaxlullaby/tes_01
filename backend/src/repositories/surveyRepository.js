const { db } = require('../db/connection');

const COUNTS = `
  (SELECT COUNT(*) FROM questions q WHERE q.survey_id = s.id) AS question_count,
  (SELECT COUNT(*) FROM invitations i WHERE i.survey_id = s.id) AS invitation_count,
  (SELECT COUNT(*) FROM responses r WHERE r.survey_id = s.id) AS response_count`;

function list({ q, status }) {
  const where = [];
  const params = [];
  if (q) { where.push('(s.title LIKE ? OR s.description LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (status) { where.push('s.status = ?'); params.push(status); }
  return db.prepare(`SELECT s.*, ${COUNTS} FROM surveys s ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY s.start_date DESC, s.id DESC`).all(...params);
}

// Kuesioner yang pernah diundangkan kepada alumni tertentu (belum termasuk yang masih draf).
const listForAlumni = (alumniId) =>
  db.prepare(`SELECT s.*, ${COUNTS},
                EXISTS (SELECT 1 FROM responses r WHERE r.survey_id = s.id AND r.alumni_id = ?) AS responded
              FROM surveys s JOIN invitations inv ON inv.survey_id = s.id AND inv.alumni_id = ?
              WHERE s.status IN ('open','closed') ORDER BY s.start_date DESC, s.id DESC`).all(alumniId, alumniId);

const findById = (id) => db.prepare(`SELECT s.*, ${COUNTS} FROM surveys s WHERE s.id = ?`).get(id);

function questionsOf(surveyId) {
  return db.prepare('SELECT id, text, type, options, required, position FROM questions WHERE survey_id = ? ORDER BY position, id')
    .all(surveyId)
    .map((q) => ({ ...q, options: q.options ? JSON.parse(q.options) : null, required: !!q.required }));
}

const create = ({ title, description, startDate, endDate }) =>
  Number(db.prepare('INSERT INTO surveys (title, description, start_date, end_date) VALUES (?,?,?,?)')
    .run(title, description, startDate, endDate).lastInsertRowid);

const update = (id, { title, description, startDate, endDate }) =>
  db.prepare('UPDATE surveys SET title = ?, description = ?, start_date = ?, end_date = ? WHERE id = ?')
    .run(title, description, startDate, endDate, id);

const setStatus = (id, status) => db.prepare('UPDATE surveys SET status = ? WHERE id = ?').run(status, id);

function replaceQuestions(surveyId, questions) {
  db.prepare('DELETE FROM questions WHERE survey_id = ?').run(surveyId);
  const insert = db.prepare('INSERT INTO questions (survey_id, text, type, options, required, position) VALUES (?,?,?,?,?,?)');
  questions.forEach((q, i) =>
    insert.run(surveyId, q.text, q.type, q.options ? JSON.stringify(q.options) : null, q.required ? 1 : 0, i + 1));
}

function remove(id) {
  db.prepare('DELETE FROM invitations WHERE survey_id = ?').run(id);
  db.prepare('DELETE FROM surveys WHERE id = ?').run(id); // pertanyaan ikut terhapus (ON DELETE CASCADE)
}

module.exports = { list, listForAlumni, findById, questionsOf, create, update, setStatus, replaceQuestions, remove };
