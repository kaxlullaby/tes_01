// Pembantu tampilan. Semua teks dari API di-escape agar tidak terjadi XSS.
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Safe(s);
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function html(strings, ...values) {
  let out = '';
  strings.forEach((s, i) => {
    out += s;
    if (i < values.length) {
      const v = values[i];
      out += Array.isArray(v) ? v.map((x) => (x instanceof Safe ? x.s : esc(x))).join('') : v instanceof Safe ? v.s : esc(v);
    }
  });
  return new Safe(out);
}

// Pesan galat sebuah kolom hilang begitu pengguna mulai memperbaikinya.
const clearFieldError = (e) => {
  const field = e.target.closest && e.target.closest('.field.invalid');
  if (!field) return;
  field.classList.remove('invalid');
  const err = field.querySelector('.err');
  if (err) err.textContent = '';
};
document.addEventListener('input', clearFieldError);
document.addEventListener('change', clearFieldError);

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export function fmtDate(s) {
  if (!s) return '-';
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
export const fmtPct = (n) => (n === null || n === undefined ? '-' : `${String(n).replace('.', ',')}%`);
export const fmtNum = (n, suffix = '') => (n === null || n === undefined ? '-' : `${String(n).replace('.', ',')}${suffix}`);

export function toast(message, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${type === 'ok' ? '' : 'bad'}`;
  el.setAttribute('role', type === 'ok' ? 'status' : 'alert');
  el.textContent = message;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), 4500);
}

export const loadingBox = () => html`<div class="state" role="status"><div class="spinner"></div>Memuat data...</div>`;
export const emptyBox = (title, text = '') => html`<div class="state"><b>${title}</b>${text}</div>`;
export const errorBox = (message) => html`<div class="state error" role="alert"><b>Gagal memuat data</b>${message}<div class="mt-s"><button class="btn ghost sm" data-retry>Coba lagi</button></div></div>`;

// Tampilkan hasil pemuatan data pada container: loading -> (kosong | data | galat).
export async function loadInto(container, loader, renderFn, isEmpty, emptyHtml) {
  container.innerHTML = loadingBox();
  try {
    const data = await loader();
    if (isEmpty && isEmpty(data)) container.innerHTML = emptyHtml;
    else renderFn(data);
  } catch (err) {
    container.innerHTML = errorBox(err.message);
    const retry = $('[data-retry]', container);
    if (retry) retry.addEventListener('click', () => loadInto(container, loader, renderFn, isEmpty, emptyHtml));
  }
}

export function debounce(fn, ms = 300) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

const FOCUSABLE = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

// Dialog: fokus pindah ke dalam dialog, Tab berputar di dalamnya, Escape menutup,
// dan fokus kembali ke elemen pemicu (R-32).
export function modal(title, bodyHtml, { wide = false } = {}) {
  const opener = document.activeElement;
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = html`<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${title}" tabindex="-1"><h2>${title}</h2><div data-body>${bodyHtml}</div></div>`;
  const dialog = $('.modal', overlay);

  const close = () => {
    document.removeEventListener('keydown', onKey, true);
    overlay.remove();
    if (opener && opener.isConnected) opener.focus();
  };
  function onKey(e) {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return;
    const items = $$(FOCUSABLE, dialog);
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  document.addEventListener('keydown', onKey, true);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  document.body.append(overlay);
  const first = $$(FOCUSABLE, dialog)[0];
  (first || dialog).focus();
  return { el: $('[data-body]', overlay), close };
}

export function confirmDialog(message, confirmLabel = 'Hapus') {
  return new Promise((resolve) => {
    const m = modal('Konfirmasi', html`<p>${message}</p><div class="foot"><button class="btn ghost" data-no>Batal</button><button class="btn danger" data-yes>${confirmLabel}</button></div>`);
    $('[data-no]', m.el).addEventListener('click', () => { m.close(); resolve(false); });
    $('[data-yes]', m.el).addEventListener('click', () => { m.close(); resolve(true); });
  });
}

// Validasi isian wajib di sisi klien + tampilan galat dari backend per kolom.
export function clearErrors(form) {
  $$('.field.invalid', form).forEach((f) => f.classList.remove('invalid'));
  $$('.field .err', form).forEach((e) => { e.textContent = ''; });
}
export function setFieldError(form, name, message) {
  const input = form.elements[name];
  const field = input && (input.closest ? input.closest('.field') : input[0] && input[0].closest('.field'));
  if (!field) return false;
  field.classList.add('invalid');
  const err = $('.err', field);
  if (err) err.textContent = message;
  return true;
}
export function checkRequired(form) {
  clearErrors(form);
  let first = null;
  $$('[required]', form).forEach((input) => {
    if (input.disabled || input.closest('[hidden]')) return;
    if (!String(input.value).trim()) {
      setFieldError(form, input.name, 'Wajib diisi');
      first = first || input;
    }
  });
  if (first) first.focus();
  return !first;
}
// Tampilkan errors dari API; kembalikan pesan yang tidak terpetakan ke kolom.
export function showApiErrors(form, err) {
  clearErrors(form);
  const unmapped = [];
  Object.entries(err.errors || {}).forEach(([name, msg]) => { if (!setFieldError(form, name, msg)) unmapped.push(msg); });
  return unmapped.length || !err.errors ? [err.message, ...unmapped].join(' ') : '';
}

export function bars(rows, { max } = {}) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return html`<div class="bars">${rows.map((r) => html`<div class="bar"><span>${r.label}</span><div class="track"><div class="fill" style="width:${Math.min(100, (r.value / top) * 100)}%"></div></div><b>${r.text ?? r.value}</b></div>`)}</div>`;
}

export const progress = (pct) => html`<div class="progress"><div class="track"><i style="width:${pct ?? 0}%"></i></div><span>${fmtPct(pct)}</span></div>`;

export const setTitle = (name) => { document.title = name ? `${name} - TracerAlumni` : 'TracerAlumni'; };

export const EMPLOYMENT = { bekerja: 'Bekerja', wirausaha: 'Wirausaha', studi_lanjut: 'Studi lanjut', mencari_kerja: 'Mencari kerja' };
export const SURVEY_STATUS = { draft: ['Draf', ''], open: ['Dibuka', 'ok'], closed: ['Ditutup', 'warn'], archived: ['Diarsipkan', ''] };
export const surveyBadge = (s) => html`<span class="badge ${SURVEY_STATUS[s][1]}">${SURVEY_STATUS[s][0]}</span>`;

// Teks masa tunggu untuk tabel respons (membedakan setiap kategori, bukan semuanya "0").
export function waitText(r) {
  switch (r.wait_category) {
    case 'menunggu': return `${r.wait_months} bulan`;
    case 'sebelum_lulus': return 'Sebelum/saat lulus';
    case 'belum_bekerja': return 'Belum bekerja';
    case 'studi_lanjut': return 'Studi lanjut';
    default: return 'Data belum tersedia';
  }
}
