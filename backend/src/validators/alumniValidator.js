const { assertValid, requireBody, str, isValidDate } = require('./common');
const { today } = require('../utils/dates');

function validateAlumni(body) {
  requireBody(body);
  const errors = {};
  const name = str(body.name);
  const nim = str(body.nim);
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const cohortId = Number(body.cohort_id);
  const graduationDate = str(body.graduation_date);

  if (!name) errors.name = 'Nama wajib diisi';
  else if (name.length > 100) errors.name = 'Nama maksimal 100 karakter';
  if (!/^\d{6,20}$/.test(nim)) errors.nim = 'NIM harus 6-20 digit angka';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) errors.email = 'Format email tidak valid';
  if (password.length < 8) errors.password = 'Kata sandi minimal 8 karakter';
  if (!Number.isInteger(cohortId) || cohortId < 1) errors.cohort_id = 'Angkatan wajib dipilih';
  if (!isValidDate(graduationDate)) errors.graduation_date = 'Tanggal lulus harus berformat YYYY-MM-DD';
  else if (graduationDate > today()) errors.graduation_date = 'Tanggal lulus tidak boleh di masa depan';
  assertValid(errors);
  return { name, nim, email, password, cohortId, graduationDate };
}

module.exports = { validateAlumni };
