import { api, session } from './api.js';
import { html, $, $$, toast, setTitle } from './ui.js';
import { renderLogin } from './pages/login.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderCohorts } from './pages/cohorts.js';
import { renderSurveyList, renderSurveyForm } from './pages/surveys.js';
import { renderInvitations } from './pages/invitations.js';
import { renderResponses, renderResponseDetail } from './pages/responses.js';
import { renderFillSurvey } from './pages/fill.js';
import { renderRekap } from './pages/rekap.js';
import { renderWaiting } from './pages/waiting.js';

// Setiap rute: pola, peran yang boleh membuka, judul tab, dan fungsi penampil.
const ROUTES = [
  { re: /^\/$/, roles: ['prodi', 'alumni'], title: 'Dashboard', view: renderDashboard },
  { re: /^\/angkatan$/, roles: ['prodi'], title: 'Angkatan', view: renderCohorts },
  { re: /^\/kuesioner$/, roles: ['prodi'], title: 'Kuesioner', view: renderSurveyList },
  { re: /^\/kuesioner\/baru$/, roles: ['prodi'], title: 'Buat kuesioner', view: (c) => renderSurveyForm(c, null) },
  { re: /^\/kuesioner\/(\d+)\/ubah$/, roles: ['prodi'], title: 'Ubah kuesioner', view: (c, m) => renderSurveyForm(c, Number(m[1])) },
  { re: /^\/undangan$/, roles: ['prodi', 'alumni'], title: 'Undangan survei', view: renderInvitations },
  { re: /^\/isi\/(\d+)$/, roles: ['alumni'], title: 'Isi survei', view: (c, m) => renderFillSurvey(c, Number(m[1])) },
  { re: /^\/respons$/, roles: ['prodi', 'alumni'], title: 'Respons', view: renderResponses },
  { re: /^\/respons\/(\d+)$/, roles: ['prodi', 'alumni'], title: 'Detail respons', view: (c, m) => renderResponseDetail(c, Number(m[1])) },
  { re: /^\/rekap$/, roles: ['prodi'], title: 'Rekap', view: renderRekap },
  { re: /^\/masa-tunggu$/, roles: ['prodi'], title: 'Analisis masa tunggu', view: renderWaiting },
];

// Dikelompokkan menurut alur kerja prodi: siapkan survei dulu, lalu baca hasilnya.
const NAV = {
  prodi: [
    ['/', 'Dashboard'],
    ['group', 'Persiapan'], ['/angkatan', 'Angkatan'], ['/kuesioner', 'Kuesioner'], ['/undangan', 'Undangan Survei'],
    ['group', 'Hasil'], ['/respons', 'Respons'], ['/rekap', 'Rekap'], ['/masa-tunggu', 'Analisis Masa Tunggu'],
  ],
  alumni: [['/', 'Dashboard'], ['/undangan', 'Undangan Saya'], ['/respons', 'Riwayat Respons']],
};

const currentPath = () => (location.hash.replace(/^#/, '') || '/').split('?')[0];

function setMenu(open, { restoreFocus = false } = {}) {
  const sidebar = $('#sidebar');
  if (!sidebar) return;
  sidebar.classList.toggle('open', open);
  $('#scrim').hidden = !open;
  $('#menu').setAttribute('aria-expanded', String(open));
  if (open) { const first = $('a', sidebar); if (first) first.focus(); }
  else if (restoreFocus) $('#menu').focus();
}

function renderShell(user) {
  const links = NAV[user.role].map(([path, label]) =>
    path === 'group' ? html`<div class="group" role="presentation">${label}</div>` : html`<a href="#${path}" data-path="${path}">${label}</a>`);
  $('#app').innerHTML = html`
    <div class="shell">
      <header class="site">
        <button id="menu" class="btn ghost sm menu-btn" aria-label="Buka menu navigasi" aria-expanded="false" aria-controls="sidebar">Menu</button>
        <a class="wordmark" href="#/">TracerAlumni</a>
        <span class="tag-sim" title="Seluruh nama, NIM, dan angka pada aplikasi ini adalah data simulasi">Data simulasi</span>
        <div class="who"><span><b>${user.name}</b><small>${user.role === 'prodi' ? 'Prodi' : 'Alumni'}</small></span><button id="logout" class="btn ghost sm">Keluar</button></div>
      </header>
      <div class="scrim" id="scrim" hidden></div>
      <aside class="sidebar" id="sidebar"><nav class="nav" aria-label="Navigasi utama">${links}</nav></aside>
      <main class="content" id="view"></main>
      <footer class="site-foot">Program Studi Teknologi Informasi, UIN Antasari Banjarmasin. Seluruh data pada aplikasi ini adalah simulasi.</footer>
    </div>`;
  $('#menu').addEventListener('click', () => setMenu(!$('#sidebar').classList.contains('open')));
  $('#scrim').addEventListener('click', () => setMenu(false, { restoreFocus: true }));
  $('#logout').addEventListener('click', logout);
}

async function logout() {
  try { await api.post('/auth/logout'); } catch { /* sesi mungkin sudah berakhir */ }
  session.clear();
  toast('Anda telah keluar');
  location.hash = '#/login';
}

// Escape menutup menu mobile bila terbuka (dialog menangani Escape-nya sendiri).
document.addEventListener('keydown', (e) => {
  const sidebar = $('#sidebar');
  if (e.key === 'Escape' && sidebar && sidebar.classList.contains('open')) setMenu(false, { restoreFocus: true });
});

function route() {
  const path = currentPath();
  const s = session.get();

  if (path === '/login') {
    if (s) { location.hash = '#/'; return; }
    setTitle('Masuk');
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
  $$('.nav a').forEach((a) => {
    const active = a.dataset.path === path || (a.dataset.path !== '/' && path.startsWith(a.dataset.path + '/'));
    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  setMenu(false);

  for (const r of ROUTES) {
    const m = r.re.exec(path);
    if (!m) continue;
    if (!r.roles.includes(s.user.role)) {
      setTitle('Akses ditolak');
      view.innerHTML = html`<div class="state error"><b>Akses ditolak</b>Halaman ini tidak tersedia untuk peran Anda.<div class="mt-s"><a class="btn ghost sm" href="#/">Kembali ke dashboard</a></div></div>`;
      return;
    }
    setTitle(r.title);
    r.view(view, m, s.user);
    return;
  }
  setTitle('Halaman tidak ditemukan');
  view.innerHTML = html`<div class="state"><b>Halaman tidak ditemukan</b><a href="#/">Kembali ke dashboard</a></div>`;
}

window.addEventListener('hashchange', route);
route();
