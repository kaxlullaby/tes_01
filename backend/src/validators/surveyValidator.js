const { assertValid, requireBody, str, isValidDate, isObject } = require('./common');

const QUESTION_TYPES = ['scale', 'choice', 'text'];

function validateQuestions(list) {
  const errors = {};
  if (!Array.isArray(list)) {
    errors.questions = 'Pertanyaan harus berupa daftar';
    return { errors, questions: [] };
  }
  if (list.length > 30) errors.questions = 'Maksimal 30 pertanyaan';
  const questions = list.map((q, i) => {
    const key = `questions[${i}]`;
    if (!isObject(q)) { errors[key] = 'Format pertanyaan tidak valid'; return null; }
    const text = str(q.text);
    const type = q.type;
    let options = null;
    if (!text) errors[`${key}.text`] = 'Teks pertanyaan wajib diisi';
    else if (text.length > 300) errors[`${key}.text`] = 'Teks pertanyaan maksimal 300 karakter';
    if (!QUESTION_TYPES.includes(type)) errors[`${key}.type`] = 'Tipe harus scale, choice, atau text';
    if (type === 'choice') {
      options = Array.isArray(q.options) ? q.options.map(str).filter(Boolean) : [];
      if (options.length < 2) errors[`${key}.options`] = 'Pertanyaan pilihan membutuhkan minimal 2 opsi';
    }
    return { text, type, options, required: q.required !== false };
  });
  return { errors, questions };
}

// `withQuestions`: pertanyaan wajib dikirim (saat membuat). Saat mengubah, pertanyaan boleh dihilangkan.
function validateSurvey(body, { withQuestions }) {
  requireBody(body);
  const errors = {};
  const title = str(body.title);
  const description = str(body.description);
  const startDate = str(body.start_date);
  const endDate = str(body.end_date);

  if (!title) errors.title = 'Judul wajib diisi';
  else if (title.length > 150) errors.title = 'Judul maksimal 150 karakter';
  if (description.length > 500) errors.description = 'Deskripsi maksimal 500 karakter';
  if (!isValidDate(startDate)) errors.start_date = 'Tanggal mulai harus berformat YYYY-MM-DD';
  if (!isValidDate(endDate)) errors.end_date = 'Tanggal selesai harus berformat YYYY-MM-DD';
  if (!errors.start_date && !errors.end_date && endDate < startDate) errors.end_date = 'Tanggal selesai tidak boleh sebelum tanggal mulai';

  let questions;
  if (withQuestions || body.questions !== undefined) {
    const result = validateQuestions(body.questions === undefined ? [] : body.questions);
    Object.assign(errors, result.errors);
    questions = result.questions;
  }
  assertValid(errors);
  return { title, description: description || null, startDate, endDate, questions };
}

function validateStatus(body) {
  requireBody(body);
  if (!['draft', 'open', 'closed', 'archived'].includes(body.status)) {
    assertValid({ status: 'Status harus draft, open, closed, atau archived' });
  }
  return body.status;
}

module.exports = { validateSurvey, validateStatus };
