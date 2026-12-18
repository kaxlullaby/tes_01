import { api, qs } from '../api.js';
import { html, $, loadInto, debounce, toast, modal, confirmDialog, emptyBox, fmtDate, checkRequired, showApiErrors, clearErrors } from '../ui.js';

export function renderCohorts(view) {
  view.innerHTML = html`
    <div class="page-head"><div><h1>Angkatan</h1><p>Kelompokkan alumni berdasarkan tahun lulus</p></div>
      <div class="head-actions"><button class="btn ghost" id="add-alumni">+ Tambah alumni</button><button class="btn" id="add-cohort">+ Tambah angkatan</button></div></div>
    <div class="panel">
      <div class="toolbar">
        <input class="grow" id="q" type="search" placeholder="Cari nama atau tahun angkatan" aria-label="Cari angkatan">
        <select id="status" aria-label="Filter status" style="width:170px"><option value="active">Aktif</option><option value="archived">Diarsipkan</option><option value="all">Semua</option></select>
      </div>
      <div id="list"></div>
    </div>`;
  const list = $('#list', view);

  const load = () => loadInto(list,
    () => api.get(`/cohorts${qs({ q: $('#q', view).value.trim(), status: $('#status', view).value })}`),
    (rows) => {
      list.innerHTML = html`<div class="tablewrap"><table class="data"><thead><tr><th>Tahun</th><th>Nama</th><th class="num">Alumni</th><th class="num">Respons</th><th>Status</th><th></th></tr></thead><tbody>
        ${rows.map((c) => html`<tr>
          <td><b>${c.year}</b></td><td>${c.name}</td><td class="num">${c.alumni_count}</td><td class="num">${c.response_count}</td>
          <td><span class="badge ${c.archived ? '' : 'ok'}">${c.archived ? 'Diarsipkan' : 'Aktif'}</span></td>
          <td class="actions">
            <button class="btn ghost sm" data-act="detail" data-id="${c.id}">Detail</button>
            <button class="btn ghost sm" data-act="edit" data-id="${c.id}">Ubah</button>
            <button class="btn ghost sm" data-act="archive" data-id="${c.id}" data-archived="${c.archived}">${c.archived ? 'Aktifkan' : 'Arsipkan'}</button>
            <button class="btn danger sm" data-act="delete" data-id="${c.id}" data-year="${c.year}">Hapus</button>
          </td></tr>`)}</tbody></table></div>`;
    },
    (rows) => rows.length === 0,
    emptyBox('Tidak ada angkatan', 'Ubah kata kunci atau filter, atau tambahkan angkatan baru.'));

  $('#q', view).addEventListener('input', debounce(load));
  $('#status', view).addEventListener('change', load);
  $('#add-cohort', view).addEventListener('click', () => cohortForm(null, load));
  $('#add-alumni', view).addEventListener('click', () => alumniForm(load));

  list.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    try {
      if (btn.dataset.act === 'detail') await cohortDetail(id);
      if (btn.dataset.act === 'edit') cohortForm(await api.get(`/cohorts/${id}`), load);
      if (btn.dataset.act === 'archive') {
        const archive = btn.dataset.archived !== '1';
        await api.patch(`/cohorts/${id}/archive`, { archived: archive });
        toast(archive ? 'Angkatan diarsipkan' : 'Angkatan diaktifkan kembali');
        load();
      }
      if (btn.dataset.act === 'delete') {
        if (!(await confirmDialog(`Hapus angkatan ${btn.dataset.year}? Tindakan ini tidak dapat dibatalkan.`))) return;
        await api.del(`/cohorts/${id}`);
        toast('Angkatan dihapus');
        load();
      }
    } catch (err) { toast(err.message, 'bad'); }
  });
  load();
}

function cohortForm(cohort, onSaved) {
  const m = modal(cohort ? 'Ubah angkatan' : 'Tambah angkatan', html`
    <form novalidate>
      <div class="alert bad" role="alert" hidden></div>
      <div class="row2">
        <div class="field"><label for="f-year">Tahun lulus</label><input id="f-year" name="year" type="number" min="1990" max="2100" required value="${cohort ? cohort.year : ''}"><span class="err"></span></div>
        <div class="field"><label for="f-name">Nama angkatan</label><input id="f-name" name="name" required maxlength="100" value="${cohort ? cohort.name : ''}"><span class="err"></span></div>
      </div>
      <div class="field"><label for="f-note">Catatan (opsional)</label><input id="f-note" name="note" maxlength="255" value="${cohort ? cohort.note || '' : ''}"><span class="err"></span></div>
      <div class="foot"><button type="button" class="btn ghost" data-cancel>Batal</button><button class="btn" type="submit">Simpan</button></div>
    </form>`);
  const form = $('form', m.el);
  $('[data-cancel]', m.el).addEventListener('click', m.close);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = $('.alert', form); box.hidden = true;
    if (!checkRequired(form)) return;
    const body = { year: Number(form.elements.year.value), name: form.elements.name.value, note: form.elements.note.value };
    try {
      if (cohort) await api.put(`/cohorts/${cohort.id}`, body); else await api.post('/cohorts', body);
      m.close(); toast(cohort ? 'Angkatan diperbarui' : 'Angkatan ditambahkan'); onSaved();
    } catch (err) {
      const msg = showApiErrors(form, err);
      if (msg) { box.textContent = msg; box.hidden = false; }
    }
  });
}

async function alumniForm(onSaved) {
  let cohorts;
  try { cohorts = (await api.get('/cohorts?status=active')); } catch (err) { toast(err.message, 'bad'); return; }
  const m = modal('Tambah alumni dan akun login', html`
    <form novalidate>
      <div class="alert bad" role="alert" hidden></div>
      <div class="row2">
        <div class="field"><label for="a-name">Nama</label><input id="a-name" name="name" required maxlength="100"><span class="err"></span></div>
        <div class="field"><label for="a-nim">NIM</label><input id="a-nim" name="nim" required inputmode="numeric" placeholder="12 digit"><span class="err"></span></div>
      </div>
      <div class="row2">
        <div class="field"><label for="a-cohort">Angkatan</label><select id="a-cohort" name="cohort_id" required><option value="">Pilih angkatan</option>${cohorts.map((c) => html`<option value="${c.id}">${c.name}</option>`)}</select><span class="err"></span></div>
        <div class="field"><label for="a-grad">Tanggal lulus</label><input id="a-grad" name="graduation_date" type="date" required><span class="err"></span></div>
      </div>
      <div class="row2">
        <div class="field"><label for="a-email">Email akun</label><input id="a-email" name="email" type="email" required><span class="err"></span></div>
        <div class="field"><label for="a-pass">Kata sandi awal</label><input id="a-pass" name="password" type="password" required minlength="8" autocomplete="new-password"><span class="err"></span></div>
      </div>
      <div class="foot"><button type="button" class="btn ghost" data-cancel>Batal</button><button class="btn" type="submit">Simpan</button></div>
    </form>`, { wide: true });
  const form = $('form', m.el);
  $('[data-cancel]', m.el).addEventListener('click', m.close);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = $('.alert', form); box.hidden = true;
    if (!checkRequired(form)) return;
    try {
      await api.post('/alumni', Object.fromEntries(new FormData(form)));
      m.close(); toast('Alumni dan akun login ditambahkan'); onSaved();
    } catch (err) {
      const msg = showApiErrors(form, err);
      if (msg) { box.textContent = msg; box.hidden = false; }
    }
  });
}

async function cohortDetail(id) {
  const [c, alumni] = await Promise.all([api.get(`/cohorts/${id}`), api.get(`/alumni?cohort_id=${id}`)]);
  const m = modal(`Detail ${c.name}`, html`
    <dl class="kv"><dt>Tahun lulus</dt><dd>${c.year}</dd><dt>Catatan</dt><dd>${c.note || '-'}</dd><dt>Status</dt><dd>${c.archived ? 'Diarsipkan' : 'Aktif'}</dd><dt>Dibuat</dt><dd>${fmtDate(c.created_at)}</dd></dl>
    <h3 class="mt">Alumni (${alumni.length})</h3>
    ${alumni.length ? html`<div class="tablewrap"><table class="data"><thead><tr><th>NIM</th><th>Nama</th><th>Email akun</th><th>Lulus</th></tr></thead><tbody>${alumni.map((a) => html`<tr><td>${a.nim}</td><td>${a.name}</td><td>${a.email || '-'}</td><td>${fmtDate(a.graduation_date)}</td></tr>`)}</tbody></table></div>` : emptyBox('Belum ada alumni')}
    <div class="foot"><button class="btn ghost" data-close>Tutup</button></div>`, { wide: true });
  $('[data-close]', m.el).addEventListener('click', m.close);
}
