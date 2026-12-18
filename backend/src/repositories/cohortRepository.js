const { db } = require('../db/connection');

const SELECT = `
  SELECT c.id, c.year, c.name, c.note, c.archived, c.created_at,
         (SELECT COUNT(*) FROM alumni a WHERE a.cohort_id = c.id) AS alumni_count,
         (SELECT COUNT(*) FROM responses r JOIN alumni a ON a.id = r.alumni_id WHERE a.cohort_id = c.id) AS response_count
  FROM cohorts c`;

function list({ q, status }) {
  const where = [];
  const params = [];
  if (q) {
    where.push('(c.name LIKE ? OR CAST(c.year AS TEXT) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  if (status === 'active') where.push('c.archived = 0');
  if (status === 'archived') where.push('c.archived = 1');
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY c.year DESC`;
  return db.prepare(sql).all(...params);
}

const findById = (id) => db.prepare(`${SELECT} WHERE c.id = ?`).get(id);
const findByYear = (year) => db.prepare('SELECT id FROM cohorts WHERE year = ?').get(year);

const create = ({ year, name, note }) =>
  Number(db.prepare('INSERT INTO cohorts (year, name, note) VALUES (?,?,?)').run(year, name, note).lastInsertRowid);

const update = (id, { year, name, note }) =>
  db.prepare('UPDATE cohorts SET year = ?, name = ?, note = ? WHERE id = ?').run(year, name, note, id);

const setArchived = (id, archived) =>
  db.prepare('UPDATE cohorts SET archived = ? WHERE id = ?').run(archived ? 1 : 0, id);

const remove = (id) => db.prepare('DELETE FROM cohorts WHERE id = ?').run(id);

module.exports = { list, findById, findByYear, create, update, setArchived, remove };
