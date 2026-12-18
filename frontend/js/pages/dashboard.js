import { api } from '../api.js';
import { html, loadInto, bars, fmtNum, fmtPct, fmtDate, emptyBox, EMPLOYMENT } from '../ui.js';

export function renderDashboard(view, _m, user) {
  view.innerHTML = html`<div class="page-head"><div><h1>Dashboard</h1><p>${user.role === 'prodi' ? 'Ringkasan partisipasi survei alumni' : 'Survei dan riwayat Anda'}</p></div></div><div id="box"></div>`;
  const box = view.querySelector('#box');
  loadInto(box, () => api.get('/dashboard'), (d) => (d.role === 'prodi' ? prodi(box, d) : alumni(box, d, user)));
}

function prodi(box, d) {
  if (!d.totals) { box.innerHTML = emptyBox('Belum ada survei', 'Buat kuesioner pada menu Kuesioner untuk memulai.'); return; }
  const t = d.totals;
  box.innerHTML = html`
    <p class="muted" style="margin-bottom:10px">Survei: <b>${d.survey.title}</b> (${fmtDate(d.survey.start_date)} - ${fmtDate(d.survey.end_date)})</p>
    <div class="stats">
      <div class="stat"><small>Alumni terdaftar</small><b>${t.total_alumni}</b><span>${t.cohorts} angkatan aktif</span></div>
      <div class="stat"><small>Diundang</small><b>${t.invited}</b><span>pada survei ini</span></div>
      <div class="stat"><small>Sudah mengisi</small><b>${t.responded}</b><span>${t.not_responded} belum mengisi</span></div>
      <div class="stat"><small>Partisipasi</small><b>${fmtPct(t.participation_pct)}</b><span>rata-rata masa tunggu ${fmtNum(d.waiting_average, ' bln')}</span></div>
    </div>
    <div class="grid g2 mt">
      <div class="panel"><h2>Partisipasi per angkatan</h2>${d.by_cohort.filter((c) => c.invited > 0).length
        ? bars(d.by_cohort.filter((c) => c.invited > 0).map((c) => ({ label: `Angkatan ${c.year}`, value: c.participation_pct ?? 0, text: `${c.responded}/${c.invited}` })), { max: 100 })
        : emptyBox('Belum ada undangan', 'Kirim undangan pada menu Undangan Survei.')}</div>
      <div class="panel"><h2>Status pekerjaan responden</h2>${d.employment.length
        ? bars(d.employment.map((e) => ({ label: EMPLOYMENT[e.status], value: e.total, text: String(e.total) })))
        : emptyBox('Belum ada respons')}</div>
    </div>`;
}

function alumni(box, d, user) {
  const p = d.profile;
  box.innerHTML = html`
    <div class="panel"><h2>${p ? p.name : user.name}</h2>
      <p class="muted">${p ? `NIM ${p.nim} - Angkatan ${p.cohort_year}` : 'Akun belum terhubung dengan data alumni'}</p></div>
    <div class="panel"><h2>Survei yang menunggu Anda</h2>
      ${d.pending.length
        ? html`<table class="data"><thead><tr><th>Survei</th><th>Tutup</th><th></th></tr></thead><tbody>${d.pending.map((s) => html`<tr><td>${s.title}</td><td>${fmtDate(s.end_date)}</td><td class="actions"><a class="btn sm" href="#/isi/${s.id}">Isi survei</a></td></tr>`)}</tbody></table>`
        : emptyBox('Tidak ada survei yang perlu diisi', 'Terima kasih. Undangan baru akan muncul di sini.')}
    </div>
    <p class="muted mt">Respons yang sudah Anda kirim: <b>${d.response_count}</b> - <a href="#/respons">lihat riwayat</a></p>`;
}
