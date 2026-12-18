import { api, session } from './api.js';
import { html, $, $$, toast, esc } from './ui.js';
import { renderLogin } from './pages/login.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderCohorts } from './pages/cohorts.js';
import { renderSurveyList, renderSurveyForm } from './pages/surveys.js';
import { renderInvitations } from './pages/invitations.js';
import { renderResponses, renderResponseDetail } from './pages/responses.js';
import { renderFillSurvey } from './pages/fill.js';
import { renderRekap } from './pages/rekap.js';
import { renderWaiting } from './pages/waiting.js';

// Setiap rute: pola, peran yang boleh membuka, dan fungsi penampil.
const ROUTES = [
  { re: /^\/$/, roles: ['prodi', 'alumni'], view: renderDashboard },
  { re: /^\/angkatan$/, roles: ['prodi'], view: renderCohorts },
  { re: /^\/kuesioner$/, roles: ['prodi'], view: renderSurveyList },
  { re: /^\/kuesioner\/baru$/, roles: ['prodi'], view: (c) => renderSurveyForm(c, null) },
  { re: /^\/kuesioner\/(\d+)\/ubah$/, roles: ['prodi'], view: (c, m) => renderSurveyForm(c, Number(m[1])) },
  { re: /^\/undangan$/, roles: ['prodi', 'alumni'], view: renderInvitations },
  { re: /^\/isi\/(\d+)$/, roles: ['alumni'], view: (c, m) => renderFillSurvey(c, Number(m[1])) },
  { re: /^\/respons$/, roles: ['prodi', 'alumni'], view: renderResponses },
  { re: /^\/respons\/(\d+)$/, roles: ['prodi', 'alumni'], view: (c, m) => renderResponseDetail(c, Number(m[1])) },
  { re: /^\/rekap$/, roles: ['prodi'], view: renderRekap },
  { re: /^\/masa-tunggu$/, roles: ['prodi'], view: renderWaiting },
];

const NAV = {
  prodi: [
    ['/', 'Dashboard'], ['group', 'Modul'],
    ['/angkatan', '1. Angkatan'], ['/kuesioner', '2. Kuesioner'], ['/respons', '3. Respons'],
    ['/rekap', '4. Rekap'], ['/undangan', '5. Undangan Survei'], ['/masa-tunggu', '6. Analisis Masa Tunggu'],
  ],
  alumni: [['/', 'Dashboard'], ['/undangan', 'Undangan Saya'], ['/respons', 'Riwayat Respons']],
};

const currentPath = () => (location.hash.replace(/^#/, '') || '/').split('?')[0];

function renderShell(user) {
  const links = NAV[user.role].map(([path, label]) =>
    path === 'group' ? html`<div class="group">${label}</div>` : html`<a href="#${path}" data-path="${path}">${label}</a>`);
  $('#app').innerHTML = html`
    <div class="app">
      <aside class="sidebar" id="sidebar">
        <div class="brand">TracerAlumni<small>Survei Alumni Program Studi TI</small></div>
        <nav class="nav" aria-label="Navigasi utama">${links}</nav>
        <div class="me"><b>${user.name}</b>${user.role === 'prodi' ? 'Program Studi' : 'Alumni'}<br><button id="logout">Keluar</button></div>
      </aside>
      <div class="main">
        <div class="topbar"><button id="menu" aria-label="Buka menu">Menu</button><b>TracerAlumni</b></div>
        <main class="content" id="view" tabindex="-1"></main>
      </div>
    </div>`;
  $('#menu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#logout').addEventListener('click', logout);
}

async function logout() {
  try { await api.post('/auth/logout'); } catch { /* sesi mungkin sudah berakhir */ }
  session.clear();
  toast('Anda telah keluar');
  location.hash = '#/login';
}

function route() {
  const path = currentPath();
  const s = session.get();

  if (path === '/login') {
    if (s) { location.hash = '#/'; return; }
    renderLogin($('#app'));
    return;
  }
  if (!s) { location.hash = '#/login'; return; }

  // Bangun ulang kerangka hanya bila belum ada atau pengguna berganti.
  if (!$('#view') || $('#app').dataset.user !== String(s.user.id)) {
    renderShell(s.user);
    $('#app').dataset.user = String(s.user.id);
  }

  const view = $('#view');
  $$('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.path === path || (a.dataset.path !== '/' && path.startsWith(a.dataset.path + '/'))));
  $('#sidebar').classList.remove('open');

  for (const r of ROUTES) {
    const m = r.re.exec(path);
    if (!m) continue;
    if (!r.roles.includes(s.user.role)) {
      view.innerHTML = html`<div class="state error"><b>Akses ditolak</b>Halaman ini tidak tersedia untuk peran Anda.<div class="mt-s"><a class="btn ghost sm" href="#/">Kembali ke dashboard</a></div></div>`;
      return;
    }
    r.view(view, m, s.user);
    return;
  }
  view.innerHTML = html`<div class="state"><b>Halaman tidak ditemukan</b><a href="#/">Kembali ke dashboard</a></div>`;
}

window.addEventListener('hashchange', route);
route();
