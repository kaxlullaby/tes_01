const express = require('express');
const rateLimit = require('express-rate-limit');
const config = require('../config');
const { authenticate, requireRole } = require('../middleware/auth');
const auth = require('../controllers/authController');
const cohorts = require('../controllers/cohortController');
const surveys = require('../controllers/surveyController');
const invitations = require('../controllers/invitationController');
const responses = require('../controllers/responseController');
const reports = require('../controllers/reportController');

const router = express.Router();
const prodi = requireRole('prodi');
const alumni = requireRole('alumni');

// Autentikasi (login dibatasi lajunya untuk menyulitkan tebak kata sandi)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: config.loginRateLimit, standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Terlalu banyak percobaan login. Coba lagi beberapa menit lagi.' },
});
router.post('/auth/login', loginLimiter, auth.login);
router.post('/auth/logout', authenticate, auth.logout);
router.get('/auth/me', authenticate, auth.me);

// Semua rute di bawah ini membutuhkan login
router.use(authenticate);

router.get('/dashboard', reports.dashboard);

// Modul 1: Angkatan (prodi)
router.get('/cohorts', prodi, cohorts.list);
router.post('/cohorts', prodi, cohorts.create);
router.get('/cohorts/:id', prodi, cohorts.get);
router.put('/cohorts/:id', prodi, cohorts.update);
router.patch('/cohorts/:id/archive', prodi, cohorts.archive);
router.delete('/cohorts/:id', prodi, cohorts.remove);
router.get('/alumni', prodi, cohorts.listAlumni);
router.post('/alumni', prodi, cohorts.createAlumni);

// Modul 2: Kuesioner (baca: semua peran, dibatasi di service; tulis: prodi)
router.get('/questionnaires', surveys.list);
router.get('/questionnaires/:id', surveys.get);
router.post('/questionnaires', prodi, surveys.create);
router.put('/questionnaires/:id', prodi, surveys.update);
router.patch('/questionnaires/:id/status', prodi, surveys.setStatus);
router.delete('/questionnaires/:id', prodi, surveys.remove);

// Modul 3: Respons (alumni mengirim; prodi membaca semua; alumni membaca miliknya)
router.get('/responses', responses.list);
router.get('/responses/:id', responses.get);
router.post('/responses', alumni, responses.create);

// Modul 5: Undangan (prodi membuat; alumni melihat miliknya)
router.get('/invitations', invitations.list);
router.post('/invitations', prodi, invitations.create);

// Modul 4 dan 6: Rekap dan analisis masa tunggu (prodi)
router.get('/reports/summary', prodi, reports.summary);
router.get('/analytics/waiting-time', prodi, reports.waitingTime);

module.exports = router;
