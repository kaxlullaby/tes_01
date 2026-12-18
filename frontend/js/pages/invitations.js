import { api, qs } from '../api.js';
import { html, $, loadInto, debounce, toast, emptyBox, fmtDate, surveyBadge } from '../ui.js';

const statusBadge = (s) => html`<span class="badge ${s === 'selesai' ? 'ok' : 'info'}">${s === 'selesai' ? 'Sudah mengisi' : 'Belum mengisi'}</span>`;

export function renderInvitations(view, _m, user) {
  return user.role === 'prodi' ? prodiView(view) : alumniView(view);
}

function alumniView(view) {
  view.innerHTML = html`<div class="page-head"><div><h1>Undangan Saya</h1><p>Survei yang ditujukan kepada Anda</p></div></div><div class="panel" id="list"></div>`;
  const list = $('#list', view);
  loadInto(list, () => api.get('/invitations'), (rows) => {
    list.innerHTML = html`<div class="tablewrap"><table class="data"><thead><tr><th>Survei</th><th>Periode</th><th>Status survei</th><th>Status Anda</th><th></th></tr></thead><tbody>
      ${rows.map((i) => {
        const open = i.survey_status === 'open';
        return html`<tr><td>${i.survey_title}</td><td>${fmtDate(i.start_date)} - ${fmtDate(i.end_date)}</td><td>${surveyBadge(i.survey_status)}</td><td>${statusBadge(i.status)}</td>
          <td class="actions">${i.status === 'selesai' ? html`<a class="btn ghost sm" href="#/respons/${i.response_id}">Lihat respons</a>` : open ? html`<a class="btn sm" href="#/isi/${i.survey_id}">Isi survei</a>` : ''}</td></tr>`;
      })}</tbody></table></div>`;
  }, (rows) => rows.length === 0, emptyBox('Belum ada undangan', 'Undangan dari program studi akan muncul di sini.'));
}

async function prodiView(view) {
  view.innerHTML = html`
    <div class="page-head"><div><h1>Undangan Survei</h1><p>Kirim undangan dalam aplikasi ke seluruh alumni satu angkatan</p></div></div>
    <div class="panel"><h2>Kirim undangan</h2>
      <form id="inv-form" class="row2" novalidate style="align-items:end">
        <div class="field"><label for="survey_id">Kuesioner</label><select id="survey_id" name="survey_id" required></select><span class="err"></span></div>
        <div class="field"><label for="cohort_id">Angkatan penerima</label><select id="cohort_id" name="cohort_id" required></select><span class="err"></span></div>
        <div><button class="btn" type="submit">Kirim undangan</button></div>
      </form>
    </div>
    <div class="panel"><h2>Daftar undangan</h2>
      <div class="toolbar">
        <input class="grow" id="q" type="search" placeholder="Cari nama atau NIM" aria-label="Cari alumni">
        <select id="f-survey" aria-label="Filter kuesioner" style="width:200px"></select>
        <select id="f-cohort" aria-label="Filter angkatan" style="width:160px"></select>
        <select id="f-status" aria-label="Filter status" style="width:170px"><option value="">Semua status</option><option value="terkirim">Belum mengisi</option><option value="selesai">Sudah mengisi</option></select>
      </div>
      <div id="list"></div>
    </div>`;

  const form = $('#inv-form', view);
  const list = $('#list', view);
  let surveys = [], cohorts = [];
  try { [surveys, cohorts] = await Promise.all([api.get('/questionnaires'), api.get('/cohorts?status=active')]); }
  catch (err) { list.innerHTML = emptyBox('Gagal memuat data', err.message); return; }

  const invitable = surveys.filter((s) => s.status === 'draft' || s.status === 'open');
  $('#survey_id', view).innerHTML = html`<option value="">Pilih kuesioner</option>${invitable.map((s) => html`<option value="${s.id}">${s.title}</option>`)}`;
  $('#cohort_id', view).innerHTML = html`<option value="">Pilih angkatan</option>${cohorts.map((c) => html`<option value="${c.id}">${c.name} (${c.alumni_count} alumni)</option>`)}`;
  $('#f-survey', view).innerHTML = html`<option value="">Semua kuesioner</option>${surveys.filter((s) => s.status !== 'draft').map((s) => html`<option value="${s.id}">${s.title}</option>`)}`;
  $('#f-cohort', view).innerHTML = html`<option value="">Semua angkatan</option>${cohorts.map((c) => html`<option value="${c.id}">${c.name}</option>`)}`;

  const load = () => loadInto(list,
    () => api.get(`/invitations${qs({ q: $('#q', view).value.trim(), survey_id: $('#f-survey', view).value, cohort_id: $('#f-cohort', view).value, status: $('#f-status', view).value })}`),
    (rows) => {
      list.innerHTML = html`<p class="hint" style="margin-bottom:8px">${rows.length} undangan - ${rows.filter((r) => r.status === 'selesai').length} sudah mengisi, ${rows.filter((r) => r.status !== 'selesai').length} belum.</p>
        <div class="tablewrap"><table class="data"><thead><tr><th>Alumni</th><th>NIM</th><th>Angkatan</th><th>Kuesioner</th><th>Dikirim</th><th>Status</th></tr></thead><tbody>
        ${rows.map((i) => html`<tr><td>${i.alumni_name}</td><td>${i.nim}</td><td>${i.cohort_year}</td><td>${i.survey_title}</td><td>${fmtDate(i.sent_at)}</td><td>${statusBadge(i.status)}</td></tr>`)}</tbody></table></div>`;
    },
    (rows) => rows.length === 0, emptyBox('Belum ada undangan', 'Pilih kuesioner dan angkatan di atas, lalu kirim undangan.'));

  $('#q', view).addEventListener('input', debounce(load));
  ['#f-survey', '#f-cohort', '#f-status'].forEach((s) => $(s, view).addEventListener('change', load));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let ok = true;
    for (const name of ['survey_id', 'cohort_id']) {
      const field = form.elements[name].closest('.field');
      const empty = !form.elements[name].value;
      field.classList.toggle('invalid', empty);
      $('.err', field).textContent = empty ? 'Wajib dipilih' : '';
      if (empty) ok = false;
    }
    if (!ok) return;
    try {
      const r = await api.post('/invitations', { survey_id: Number(form.elements.survey_id.value), cohort_id: Number(form.elements.cohort_id.value) });
      toast(`${r.created} undangan terkirim${r.skipped ? `, ${r.skipped} alumni sudah pernah diundang` : ''}`);
      load();
    } catch (err) { toast(err.message, 'bad'); }
  });
  load();
}
