const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('node:crypto');
const config = require('../config');
const userRepo = require('../repositories/userRepository');
const { unauthorized } = require('../utils/errors');

// Hash tiruan agar waktu respons login tidak membedakan email yang ada dan tidak ada.
const DUMMY_HASH = bcrypt.hashSync('tidak-dipakai', 10);

function publicUser(user, alumni) {
  return {
    id: user.id, name: user.name, email: user.email, role: user.role,
    alumni: alumni ? { id: alumni.id, nim: alumni.nim, cohort_year: alumni.cohort_year } : null,
  };
}

function login({ email, password }) {
  const user = userRepo.findByEmail(email);
  const ok = bcrypt.compareSync(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Email atau kata sandi salah');

  userRepo.purgeExpiredTokens();
  const token = jwt.sign({ sub: String(user.id), role: user.role, jti: randomUUID() }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: config.jwtExpiresIn,
  });
  const alumni = user.role === 'alumni' ? userRepo.findAlumniByUserId(user.id) : null;
  return { token, user: publicUser(user, alumni) };
}

// Logout: token dimasukkan daftar cabut sehingga tidak dapat dipakai lagi walau belum kedaluwarsa.
function logout({ jti, exp }) {
  userRepo.revokeToken(jti, exp);
}

function me(reqUser) {
  const alumni = reqUser.alumniId ? userRepo.findAlumniByUserId(reqUser.id) : null;
  return publicUser(reqUser, alumni);
}

module.exports = { login, logout, me };
