const jwt = require('jsonwebtoken');
const config = require('../config');
const userRepo = require('../repositories/userRepository');
const { unauthorized, forbidden } = require('../utils/errors');

// Memastikan permintaan membawa JWT yang sah, belum dicabut (logout), dan akunnya masih ada.
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw unauthorized('Sesi tidak valid atau sudah berakhir');
  }
  if (userRepo.isTokenRevoked(payload.jti)) throw unauthorized('Sesi sudah berakhir, silakan login kembali');

  const user = userRepo.findById(Number(payload.sub));
  if (!user) throw unauthorized('Akun tidak ditemukan');

  const alumni = user.role === 'alumni' ? userRepo.findAlumniByUserId(user.id) : null;
  req.user = { id: user.id, name: user.name, email: user.email, role: user.role, alumniId: alumni ? alumni.id : null };
  req.token = { jti: payload.jti, exp: payload.exp };
  next();
}

// Otorisasi berbasis peran; dipanggil setelah authenticate.
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw forbidden();
  next();
};

module.exports = { authenticate, requireRole };
