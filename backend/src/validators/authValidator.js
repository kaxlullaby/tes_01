const { assertValid, requireBody, str } = require('./common');

function validateLogin(body) {
  requireBody(body);
  const errors = {};
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email) errors.email = 'Email wajib diisi';
  if (!password) errors.password = 'Kata sandi wajib diisi';
  assertValid(errors);
  return { email, password };
}

module.exports = { validateLogin };
