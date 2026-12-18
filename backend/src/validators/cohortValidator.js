const { assertValid, requireBody, str } = require('./common');

function validateCohort(body) {
  requireBody(body);
  const errors = {};
  const year = Number(body.year);
  const name = str(body.name);
  const note = str(body.note);
  if (!Number.isInteger(year) || year < 1990 || year > 2100) errors.year = 'Tahun harus bilangan bulat antara 1990 dan 2100';
  if (!name) errors.name = 'Nama angkatan wajib diisi';
  else if (name.length > 100) errors.name = 'Nama angkatan maksimal 100 karakter';
  if (note.length > 255) errors.note = 'Catatan maksimal 255 karakter';
  assertValid(errors);
  return { year, name, note: note || null };
}

function validateArchive(body) {
  requireBody(body);
  if (typeof body.archived !== 'boolean') assertValid({ archived: 'Nilai archived harus true atau false' });
  return body.archived;
}

module.exports = { validateCohort, validateArchive };
