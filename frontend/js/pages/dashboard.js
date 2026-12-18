import { api } from '../api.js';
import { html, loadInto, bars, progress, fmtNum, fmtPct, fmtDate, emptyBox, EMPLOYMENT } from '../ui.js';

export function renderDashboard(view, _m, user) {
  view.innerHTML = html`<div class="page-head"><div><h1>Dashboard</h1><p>${user.role === 'prodi' ? 'Yang perlu ditindaklanjuti dan ringkasan partisipasi' : 'Survei dan riwayat Anda'}</p></div></div><div id="box"></div>`;
  const box = view.querySelector('#box');
  loadInto(box, () => api.get('/dashboard'), (d) => (d.role === 'prodi' ? prodi(box, d) : alumni(box, d, user)));
}

// Selisih hari kalender dari hari ini ke tanggal YYYY-MM-DD.
function daysUntil(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const now = new Date();
  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - a) / 86400000);
}

function leadSentence(d) {
  const { survey, totals } = d;
  const days = daysUntil(survey.end_date);
  let when;
  if (survey.status !== 'open') when = html`<b>${survey.title}</b> berstatus ${survey.status === 'closed' ? 'ditutup' : 'diarsipkan'}.`;
  else if (days > 0) when = html`<b>${survey.title}</b> ditutup ${days} hari lagi.`;
  else if (days === 0) when = html`<b>${survey.title}</b> ditutup hari ini.`;
  else when = html`Periode <b>${survey.title}</b> sudah lewat ${-days} hari tetapi survei masih dibuka.`;
  const rest = totals.invited === 0
    ? 'Belum ada alumni yang diundang.'
    : `${totals.not_responded} dari ${totals.invited} alumni yang diundang belum mengisi.`;
  return html`${when} ${rest}`;
}

// Daftar tindakan berasal dari data aktual: angkatan belum diundang dan angkatan dengan partisipasi terendah.
function actions(d) {
  const items = [];
  const notInvited = d.by_cohort.filter((c) => c.invited === 0 && c.alumni_total > 0);
  notInvited.forEach((c) => items.push({ text: `Angkatan ${c.year} (${c.alumni_total} alumni) belum diundang`, href: '#/undangan', label: 'Kirim undangan' }));
  const invited = d.by_cohort.filter((c) => c.invited > 0 && c.not_responded > 0)
    .sort((a, b) => a.participation_pct - b.participation_pct);
  if (invited.length) {
    const c = invited[0];
    items.push({ text: `Angkatan ${c.year} paling rendah: ${fmtPct(c.participation_pct)} (${c.responded} dari ${c.invited})`, href: '#/undangan', label: 'Lihat yang belum mengisi' });
  }
  return items;
}

function prodi(box, d) {
  if (!d.totals) { box.innerHTML = emptyBox('Belum ada survei', 'Buat kuesioner pada menu Kuesioner untuk memulai.'); return; }
  const t = d.totals;
  const todo = actions(d);
  const shown = d.by_cohort.filter((c) => c.invited > 0);
  box.innerHTML = html`
    <p class="lead">${leadSentence(d)}</p>
    <section class="panel" aria-labelledby="h-todo"><h2 id="h-todo">Perlu tindakan</h2>
      ${todo.length
        ? html`<ul class="todo">${todo.map((i) => html`<li><span>${i.text}</span><a class="btn ghost sm" href="${i.href}">${i.label}</a></li>`)}</ul>`
        : html`<p class="muted">Tidak ada yang perlu ditindaklanjuti. Semua angkatan sudah diundang dan sudah ada respons.</p>`}
    </section>
    <div class="stats">
      <div class="stat"><small>Alumni terdaftar</small><b>${t.total_alumni}</b><span>${t.cohorts} angkatan aktif</span></div>
      <div class="stat"><small>Diundang</small><b>${t.invited}</b><span>${fmtDate(d.survey.start_date)} s.d. ${fmtDate(d.survey.end_date)}</span></div>
      <div class="stat"><small>Sudah mengisi</small><b>${t.responded}</b><span>${t.not_responded} belum mengisi</span></div>
      <div class="stat focus"><small>Partisipasi</small><b>${fmtPct(t.participation_pct)}</b><span>rata-rata masa tunggu ${fmtNum(d.waiting_average, ' bln')}</span></div>
    </div>
    <div class="cols mt">
      <section class="panel" aria-labelledby="h-cohort"><h2 id="h-cohort">Partisipasi per angkatan</h2>
        ${shown.length
          ? html`<div class="tablewrap"><table class="data"><thead><tr><th>Angkatan</th><th class="num">Diundang</th><th class="num">Mengisi</th><th>Partisipasi</th></tr></thead><tbody>${shown.map((c) => html`<tr><td><b>${c.year}</b></td><td class="num">${c.invited}</td><td class="num">${c.responded}</td><td>${progress(c.participation_pct)}</td></tr>`)}</tbody></table></div>`
          : emptyBox('Belum ada undangan', 'Kirim undangan pada menu Undangan Survei.')}
      </section>
      <section class="panel" aria-labelledby="h-job"><h2 id="h-job">Status pekerjaan responden</h2>
        ${d.employment.length
          ? bars(d.employment.map((e) => ({ label: EMPLOYMENT[e.status], value: e.total, text: String(e.total) })))
          : emptyBox('Belum ada respons')}
      </section>
    </div>`;
}

function alumni(box, d, user) {
  const p = d.profile;
  box.innerHTML = html`
    <p class="lead">${p ? p.name : user.name}</p>
    <p class="muted">${p ? `NIM ${p.nim}, Angkatan ${p.cohort_year}` : 'Akun belum terhubung dengan data alumni'}</p>
    <section class="panel" aria-labelledby="h-wait"><h2 id="h-wait">Survei yang menunggu Anda</h2>
      ${d.pending.length
        ? html`<div class="tablewrap"><table class="data"><thead><tr><th>Survei</th><th>Tutup</th><th></th></tr></thead><tbody>${d.pending.map((s) => html`<tr><td>${s.title}</td><td>${fmtDate(s.end_date)}</td><td class="actions"><a class="btn sm" href="#/isi/${s.id}">Isi survei</a></td></tr>`)}</tbody></table></div>`
        : emptyBox('Tidak ada survei yang perlu diisi', 'Undangan baru dari program studi akan muncul di sini.')}
    </section>
    <p class="muted mt">Respons yang sudah Anda kirim: <b>${d.response_count}</b>. <a href="#/respons">Lihat riwayat</a></p>`;
}
