const cohortRepo = require('../repositories/cohortRepository');
const alumniRepo = require('../repositories/alumniRepository');
const userRepo = require('../repositories/userRepository');
const bcrypt = require('bcryptjs');
const { transaction } = require('../db/connection');
const { notFound, conflict } = require('../utils/errors');

const list = (filters) => cohortRepo.list(filters);

function get(id) {
  const cohort = cohortRepo.findById(id);
  if (!cohort) throw notFound('Angkatan tidak ditemukan');
  return cohort;
}

function create(data) {
  if (cohortRepo.findByYear(data.year)) throw conflict(`Angkatan ${data.year} sudah ada`);
  return get(cohortRepo.create(data));
}

function update(id, data) {
  get(id);
  const sameYear = cohortRepo.findByYear(data.year);
  if (sameYear && sameYear.id !== id) throw conflict(`Angkatan ${data.year} sudah ada`);
  cohortRepo.update(id, data);
  return get(id);
}

function setArchived(id, archived) {
  get(id);
  cohortRepo.setArchived(id, archived);
  return get(id);
}

// Angkatan yang sudah punya alumni dianggap punya riwayat: tidak boleh dihapus, hanya diarsipkan.
function remove(id) {
  const cohort = get(id);
  if (cohort.alumni_count > 0) {
    throw conflict('Angkatan ini sudah memiliki alumni. Arsipkan angkatan agar riwayatnya tetap tersimpan.');
  }
  cohortRepo.remove(id);
}

// Membuat profil alumni sekaligus akun login-nya, terhubung ke satu angkatan.
function addAlumni(data) {
  const cohort = get(data.cohortId);
  if (cohort.archived) throw conflict('Angkatan yang diarsipkan tidak dapat menerima alumni baru');
  if (alumniRepo.nimExists(data.nim)) throw conflict('NIM sudah terdaftar');
  if (userRepo.emailExists(data.email)) throw conflict('Email sudah terdaftar');

  const id = transaction(() => {
    const userId = userRepo.create({
      name: data.name, email: data.email, role: 'alumni',
      passwordHash: bcrypt.hashSync(data.password, 10),
    });
    return alumniRepo.create({ userId, cohortId: data.cohortId, nim: data.nim, name: data.name, graduationDate: data.graduationDate });
  });
  return alumniRepo.findById(id);
}

const listAlumni = (filters) => alumniRepo.list(filters);

module.exports = { list, get, create, update, setArchived, remove, addAlumni, listAlumni };
