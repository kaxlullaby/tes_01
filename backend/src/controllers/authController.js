const authService = require('../services/authService');
const { validateLogin } = require('../validators/authValidator');
const { ok } = require('../utils/http');

exports.login = (req, res) => ok(res, authService.login(validateLogin(req.body)));
exports.logout = (req, res) => { authService.logout(req.token); res.status(204).end(); };
exports.me = (req, res) => ok(res, authService.me(req.user));
