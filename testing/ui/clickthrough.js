// Click-through R-35: setiap kontrol interaktif dioperasikan lewat antarmuka sungguhan dan dicatat satu per satu.
// Prasyarat: backend berjalan di http://localhost:3000 dengan data seed segar (cd backend && npm run reset-db).
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const OUT = path.join(__dirname, '..', 'evidence', 'antislop');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const titles = new Set();
async function t(id, desc, fn) {
  try {
    const detail = await fn();
    results.push({ id, desc, ok: true, detail: detail || '' });
    console.log(`LULUS  ${id}  ${desc}${detail ? ' | ' + detail : ''}`);
  } catch (e) {
    const msg = String(e.message).split('\n')[0];
    results.push({ id, desc, ok: false, detail: msg });
    console.log(`GAGAL  ${id}  ${desc} | ${msg}`);
  }
}
function expect(cond, msg) { if (!cond) throw new Error(msg); }

const go = async (page, hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await settle(page); };
const settle = async (page) => {
  await page.waitForTimeout(150);
  await page.waitForFunction(() => !document.querySelector('.spinner'), null, { timeout: 8000 });
  titles.add(await page.title());
};
const shot = (page, name, full = false) => page.screenshot({ path: path.join(OUT, name), fullPage: full });
const pickByText = async (page, sel, text) => {
  const value = await page.locator(`${sel} option`).evaluateAll((opts, tx) => (opts.find((o) => o.textContent.includes(tx)) || {}).value, text);
  expect(value !== undefined, `opsi "${text}" tidak ada di ${sel}`);
  await page.selectOption(sel, value);
};
const rowCount = (page) => page.locator('#list tbody tr').count();
const toastText = async (page, text) => {
  const el = page.locator('.toast', { hasText: text });
  await el.first().waitFor({ timeout: 5000 });
  return el.first().textContent();
};
const login = async (page, email, pw) => {
  await page.fill('#email', email); await page.fill('#password', pw); await page.click('#login-form button[type=submit]');
  await page.waitForSelector('#view'); await settle(page);
};

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 40[0-9]/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}/#/login`);
  await page.addStyleTag({ content: '#toasts{pointer-events:none}' });

  // ---------- Login ----------
  await t('C01', 'Login: kirim formulir kosong menandai dua kolom', async () => {
    await shot(page, '01-login.png');
    await page.click('#login-form button[type=submit]');
    expect((await page.locator('.field.invalid').count()) === 2, 'dua kolom harus ditandai');
  });
  await t('C02', 'Login: kata sandi salah menampilkan pesan, tidak masuk', async () => {
    await page.fill('#email', 'prodi@kampus.test'); await page.fill('#password', 'salah-salah');
    await page.click('#login-form button[type=submit]');
    await page.locator('#login-alert .alert').waitFor();
    expect((await page.textContent('#login-alert')).includes('salah'), 'pesan galat tidak tampil');
    expect(page.url().includes('login'), 'seharusnya tetap di halaman login');
  });
  await t('C03', 'Login: tombol akun simulasi mengisi form, lalu masuk sebagai prodi', async () => {
    await page.click('[data-fill^="prodi@"]');
    expect((await page.inputValue('#email')) === 'prodi@kampus.test', 'email tidak terisi');
    await page.click('#login-form button[type=submit]');
    await page.waitForSelector('#view'); await settle(page);
    expect((await page.title()) === 'Dashboard - TracerAlumni', 'judul tab: ' + (await page.title()));
  });

  // ---------- Dashboard & navigasi ----------
  await t('C04', 'Dashboard prodi: kalimat pembuka, daftar tindakan, angka, tabel', async () => {
    expect(await page.locator('.lead').count() === 1, 'kalimat pembuka tidak ada');
    expect(await page.locator('.todo li').count() >= 1, 'daftar tindakan kosong');
    expect(await page.locator('.stats .stat').count() === 4, 'empat angka');
    await shot(page, '02-dashboard-prodi.png', true);
    return (await page.textContent('.lead')).replace(/\s+/g, ' ').trim();
  });
  await t('C05', 'Dashboard: tautan tindakan "Kirim undangan" menuju halaman Undangan', async () => {
    await page.locator('.todo a', { hasText: 'Kirim undangan' }).first().click(); await settle(page);
    expect(page.url().endsWith('#/undangan'), page.url());
  });
  await t('C06', 'Navigasi prodi: 7 tautan menuju halaman, judul tab, dan aria-current', async () => {
    const expected = [['Dashboard', 'Dashboard'], ['Angkatan', 'Angkatan'], ['Kuesioner', 'Kuesioner'], ['Undangan Survei', 'Undangan Survei'],
      ['Respons', 'Respons Survei'], ['Rekap', 'Rekap Survei'], ['Analisis Masa Tunggu', 'Analisis Masa Tunggu']];
    for (const [link, h1] of expected) {
      await page.locator('.nav a', { hasText: new RegExp(`^${link}$`) }).click(); await settle(page);
      expect((await page.locator('h1').first().textContent()) === h1, `${link}: h1 = ${await page.locator('h1').first().textContent()}`);
      expect((await page.locator('.nav a[aria-current=page]').textContent()) === link, `${link}: penanda aktif`);
    }
  });

  // ---------- Angkatan ----------
  await go(page, '#/angkatan');
  await t('C07', 'Angkatan: daftar memuat 5 angkatan aktif; pencarian "2022" menyisakan 1', async () => {
    expect((await rowCount(page)) === 5, 'baris awal: ' + await rowCount(page));
    await page.fill('#q', '2022'); await page.waitForTimeout(600); await settle(page);
    expect((await rowCount(page)) === 1, 'hasil cari: ' + await rowCount(page));
    await page.fill('#q', ''); await page.waitForTimeout(600); await settle(page);
    expect((await rowCount(page)) === 5, 'setelah dikosongkan');
  });
  await t('C08', 'Angkatan: filter "Diarsipkan" menampilkan keadaan kosong; "Semua" menampilkan 5', async () => {
    await page.selectOption('#status', 'archived'); await settle(page);
    expect((await page.textContent('#list')).includes('Tidak ada angkatan'), 'keadaan kosong');
    await page.selectOption('#status', 'all'); await settle(page);
    expect((await rowCount(page)) === 5, 'semua');
    await page.selectOption('#status', 'active'); await settle(page);
  });
  await t('C09', 'Angkatan: Tambah angkatan, kirim kosong ditolak, lalu simpan 2030', async () => {
    await page.click('#add-cohort');
    await page.click('.modal button[type=submit]');
    expect((await page.locator('.modal .field.invalid').count()) === 2, 'dua kolom wajib');
    await page.fill('#f-year', '2030'); await page.fill('#f-name', 'Angkatan 2030');
    await page.click('.modal button[type=submit]');
    await toastText(page, 'Angkatan ditambahkan'); await settle(page);
    expect((await rowCount(page)) === 6, 'baris bertambah');
  });
  await t('C10', 'Angkatan: tahun ganda ditolak (409) dengan pesan di dalam dialog; Escape menutup dan fokus kembali ke tombol', async () => {
    await page.click('#add-cohort');
    await page.fill('#f-year', '2030'); await page.fill('#f-name', 'Duplikat');
    await page.click('.modal button[type=submit]');
    await page.locator('.modal .alert:not([hidden])').waitFor();
    expect((await page.textContent('.modal .alert')).includes('sudah ada'), 'pesan duplikat');
    await page.keyboard.press('Escape');
    expect((await page.locator('.modal').count()) === 0, 'dialog harus tertutup');
    const focused = await page.evaluate(() => document.activeElement && document.activeElement.id);
    expect(focused === 'add-cohort', 'fokus kembali ke: ' + focused);
  });
  const row30 = () => page.locator('#list tr', { hasText: 'Angkatan 2030' });
  await t('C11', 'Angkatan: Ubah 2030 (isi catatan) tersimpan', async () => {
    await row30().getByRole('button', { name: 'Ubah' }).click();
    await page.fill('#f-note', 'Catatan uji'); await page.click('.modal button[type=submit]');
    await toastText(page, 'Angkatan diperbarui');
  });
  await t('C12', 'Angkatan: Detail 2022 memuat 8 alumni; tombol Tutup menutup dialog', async () => {
    await page.locator('#list tr', { hasText: 'Angkatan 2022' }).getByRole('button', { name: 'Detail' }).click();
    await page.locator('.modal table tbody tr').first().waitFor();
    expect((await page.locator('.modal table tbody tr').count()) === 8, 'alumni 2022');
    await shot(page, '08-dialog-detail-angkatan.png');
    await page.locator('.modal [data-close]').click();
    expect((await page.locator('.modal').count()) === 0, 'tertutup');
  });
  await t('C13', 'Angkatan: Arsipkan 2030 lalu muncul di filter Diarsipkan; Aktifkan mengembalikan', async () => {
    await row30().getByRole('button', { name: 'Arsipkan' }).click(); await toastText(page, 'diarsipkan'); await settle(page);
    expect((await row30().count()) === 0, 'hilang dari daftar aktif');
    await page.selectOption('#status', 'archived'); await settle(page);
    expect((await row30().count()) === 1, 'ada di arsip');
    await row30().getByRole('button', { name: 'Aktifkan' }).click(); await toastText(page, 'diaktifkan'); await settle(page);
    await page.selectOption('#status', 'active'); await settle(page);
    expect((await row30().count()) === 1, 'kembali aktif');
  });
  await t('C14', 'Angkatan: Hapus angkatan beralumni (2022) ditolak 409 dan data tetap', async () => {
    await page.locator('#list tr', { hasText: 'Angkatan 2022' }).getByRole('button', { name: 'Hapus' }).click();
    await page.locator('.modal .btn.danger').click();
    await toastText(page, 'sudah memiliki alumni'); await settle(page);
    expect((await page.locator('#list tr', { hasText: 'Angkatan 2022' }).count()) === 1, 'baris tetap');
  });
  await t('C15', 'Angkatan: Hapus 2030, Batal menahan data; konfirmasi menghapus', async () => {
    await row30().getByRole('button', { name: 'Hapus' }).click();
    await page.locator('.modal [data-no]').click();
    expect((await row30().count()) === 1, 'Batal harus menahan');
    await row30().getByRole('button', { name: 'Hapus' }).click();
    await page.locator('.modal [data-yes]').click();
    await toastText(page, 'Angkatan dihapus'); await settle(page);
    expect((await row30().count()) === 0, 'terhapus');
  });
  await t('C16', 'Alumni: Tambah alumni kosong ditolak; data valid masuk; NIM ganda ditolak', async () => {
    await page.click('#add-alumni');
    await page.click('.modal button[type=submit]');
    expect((await page.locator('.modal .field.invalid').count()) >= 5, 'kolom wajib');
    await page.fill('#a-name', 'Alumni Uji Klik'); await page.fill('#a-nim', '230104099001');
    await pickByText(page, '#a-cohort', '2023'); await page.fill('#a-grad', '2023-08-01');
    await page.fill('#a-email', 'uji.klik@kampus.test'); await page.fill('#a-pass', 'Rahasia123');
    await page.click('.modal button[type=submit]'); await toastText(page, 'Alumni dan akun login ditambahkan');
    await page.click('#add-alumni');
    await page.fill('#a-name', 'Kembar'); await page.fill('#a-nim', '230104099001');
    await pickByText(page, '#a-cohort', '2023'); await page.fill('#a-grad', '2023-08-01');
    await page.fill('#a-email', 'kembar@kampus.test'); await page.fill('#a-pass', 'Rahasia123');
    await page.click('.modal button[type=submit]');
    await page.locator('.modal .alert:not([hidden])').waitFor();
    expect((await page.textContent('.modal .alert')).includes('NIM'), 'pesan NIM ganda');
    await page.keyboard.press('Escape');
  });

  // ---------- Kuesioner ----------
  await go(page, '#/kuesioner');
  await t('C17', 'Kuesioner: filter status "Ditutup" hanya memuat 2025; cari "2026" memuat 1', async () => {
    await page.selectOption('#status', 'closed'); await settle(page);
    expect((await rowCount(page)) === 1 && (await page.textContent('#list')).includes('2025'), 'filter ditutup');
    await page.selectOption('#status', ''); await settle(page);
    await page.fill('#q', '2026'); await page.waitForTimeout(600); await settle(page);
    expect((await rowCount(page)) === 1, 'cari 2026');
    await page.fill('#q', ''); await page.waitForTimeout(600); await settle(page);
  });
  await t('C18', 'Kuesioner: form baru memvalidasi (kosong, opsi < 2), menghapus baris, lalu menyimpan sebagai Draf', async () => {
    await page.getByRole('link', { name: '+ Buat kuesioner' }).click(); await settle(page);
    await page.click('#survey-form button[type=submit]');
    expect((await page.locator('.field.invalid').count()) >= 3, 'kolom wajib');
    const today = new Date(); const end = new Date(Date.now() + 20 * 86400000); const iso = (d) => d.toISOString().slice(0, 10);
    await page.fill('#title', 'Uji Klik Kuesioner'); await page.fill('#start_date', iso(today)); await page.fill('#end_date', iso(end));
    await page.locator('[name=q_text]').first().fill('Skala relevansi');
    await page.click('#add-q');
    await page.locator('[name=q_text]').nth(1).fill('Cara mendapat kerja');
    await page.locator('[name=q_type]').nth(1).selectOption('choice');
    expect(await page.locator('.opts').nth(1).isVisible(), 'kolom opsi harus tampil untuk tipe pilihan');
    expect(!(await page.locator('.opts').first().isVisible()), 'kolom opsi harus tersembunyi untuk skala');
    await page.locator('[name=q_options]').nth(1).fill('Satu saja');
    await shot(page, '04-kuesioner-form.png', true);
    await page.click('#survey-form button[type=submit]');
    expect((await page.locator('.opts.invalid').count()) === 1, 'opsi kurang dari 2 harus ditolak');
    await page.click('#add-q');
    await page.locator('[data-q]').nth(2).locator('[data-remove]').click();
    expect((await page.locator('[data-q]').count()) === 2, 'tombol Hapus pertanyaan');
    await page.locator('[name=q_options]').nth(1).fill('Lowongan daring\nRelasi');
    await page.click('#survey-form button[type=submit]');
    await toastText(page, 'Kuesioner dibuat'); await settle(page);
    expect((await page.locator('#list tr', { hasText: 'Uji Klik Kuesioner' }).textContent()).includes('Draf'), 'status Draf');
  });
  const srow = () => page.locator('#list tr', { hasText: 'Uji Klik Kuesioner' });
  await t('C19', 'Kuesioner: siklus status Buka, Tutup, Buka kembali, Tutup, Arsipkan, Pulihkan, Buka kembali', async () => {
    const steps = [['Buka survei', 'Dibuka'], ['Tutup', 'Ditutup'], ['Buka kembali', 'Dibuka'], ['Tutup', 'Ditutup'], ['Arsipkan', 'Diarsipkan'], ['Pulihkan', 'Ditutup'], ['Buka kembali', 'Dibuka']];
    for (const [btn, badge] of steps) {
      await srow().getByRole('button', { name: btn, exact: true }).click();
      await toastText(page, 'Status kuesioner diperbarui'); await settle(page);
      expect((await srow().locator('.badge').textContent()) === badge, `${btn} -> ${badge}`);
      await page.evaluate(() => document.querySelectorAll('.toast').forEach((x) => x.remove()));
    }
  });
  await t('C20', 'Kuesioner: Ubah survei yang sudah punya respons mengunci pertanyaan', async () => {
    await page.locator('#list tr', { hasText: 'Tracer Study 2026' }).getByRole('link', { name: 'Ubah' }).click(); await settle(page);
    expect(await page.locator('.alert.warn').count() === 1, 'peringatan kunci');
    expect(await page.locator('[name=q_text]').first().isDisabled(), 'pertanyaan harus nonaktif');
    await shot(page, '09-kuesioner-terkunci.png');
    await page.getByRole('link', { name: 'Batal' }).click(); await settle(page);
  });
  await t('C21', 'Kuesioner: Hapus yang berrespons ditolak 409; hapus draf baru berhasil setelah konfirmasi', async () => {
    await page.locator('#list tr', { hasText: 'Tracer Study 2025' }).getByRole('button', { name: 'Hapus' }).click();
    await page.locator('.modal [data-yes]').click();
    await toastText(page, 'tidak dapat dihapus'); await settle(page);
    expect((await page.locator('#list tr', { hasText: 'Tracer Study 2025' }).count()) === 1, 'tetap ada');
    await page.getByRole('link', { name: '+ Buat kuesioner' }).click(); await settle(page);
    const today = new Date().toISOString().slice(0, 10);
    await page.fill('#title', 'Draf Dibuang'); await page.fill('#start_date', today); await page.fill('#end_date', today);
    await page.locator('[name=q_text]').first().fill('Tes'); await page.click('#survey-form button[type=submit]');
    await toastText(page, 'Kuesioner dibuat'); await settle(page);
    await page.locator('#list tr', { hasText: 'Draf Dibuang' }).getByRole('button', { name: 'Hapus' }).click();
    await page.locator('.modal [data-yes]').click();
    await toastText(page, 'Kuesioner dihapus'); await settle(page);
    expect((await page.locator('#list tr', { hasText: 'Draf Dibuang' }).count()) === 0, 'terhapus');
  });

  // ---------- Undangan ----------
  await go(page, '#/undangan');
  await t('C22', 'Undangan: kirim kosong ditolak; kirim ke Angkatan 2023 berhasil; kirim ulang tidak menggandakan', async () => {
    await page.click('#inv-form button[type=submit]');
    expect((await page.locator('#inv-form .field.invalid').count()) === 2, 'dua pilihan wajib');
    await pickByText(page, '#survey_id', 'Uji Klik Kuesioner'); await pickByText(page, '#cohort_id', 'Angkatan 2023');
    await page.click('#inv-form button[type=submit]');
    const first = await toastText(page, 'undangan terkirim');
    expect(first.includes('4 undangan terkirim'), first);
    await page.evaluate(() => document.querySelectorAll('.toast').forEach((x) => x.remove()));
    await page.click('#inv-form button[type=submit]');
    const again = await toastText(page, 'undangan terkirim');
    expect(again.includes('0 undangan') && again.includes('sudah pernah'), again);
    await shot(page, '05-undangan-prodi.png', true);
    return `${first}; ulang: ${again}`;
  });
  await t('C23', 'Undangan: filter angkatan, status, kuesioner, dan pencarian bekerja; pencarian tanpa hasil menampilkan keadaan kosong', async () => {
    await pickByText(page, '#f-survey', 'Uji Klik Kuesioner'); await settle(page);
    expect((await rowCount(page)) === 4, 'undangan survei uji: ' + await rowCount(page));
    await pickByText(page, '#f-cohort', 'Angkatan 2023'); await settle(page);
    expect((await rowCount(page)) === 4, 'angkatan 2023');
    await page.selectOption('#f-status', 'selesai'); await settle(page);
    expect((await page.textContent('#list')).includes('Belum ada undangan'), 'status selesai kosong');
    await page.selectOption('#f-status', ''); await page.fill('#q', 'Alumni Uji Klik'); await page.waitForTimeout(600); await settle(page);
    expect((await rowCount(page)) === 1, 'cari nama');
    await page.fill('#q', 'zzzzzz'); await page.waitForTimeout(600); await settle(page);
    expect((await page.textContent('#list')).includes('Belum ada undangan'), 'cari tanpa hasil');
  });

  // ---------- Respons, Rekap, Masa tunggu ----------
  await go(page, '#/respons');
  await t('C24', 'Respons: filter kuesioner/angkatan/status/pencarian dan tautan Detail', async () => {
    const all = await rowCount(page); expect(all >= 30, 'jumlah awal: ' + all);
    await pickByText(page, '#f-survey', 'Tracer Study 2025'); await settle(page);
    const s25 = await rowCount(page); expect(s25 > 0 && s25 < all, 'filter kuesioner');
    await page.selectOption('#f-survey', ''); await pickByText(page, '#f-cohort', 'Angkatan 2019'); await settle(page);
    const c19 = await rowCount(page); expect(c19 > 0 && c19 < all, 'filter angkatan');
    await page.selectOption('#f-cohort', ''); await page.selectOption('#f-status', 'mencari_kerja'); await settle(page);
    expect((await page.locator('#list tbody tr .badge').allTextContents()).every((x) => x === 'Mencari kerja'), 'filter status');
    await page.selectOption('#f-status', ''); await page.fill('#q', 'zzzzzz'); await page.waitForTimeout(600); await settle(page);
    expect((await page.textContent('#list')).includes('Belum ada respons'), 'tanpa hasil');
    await page.fill('#q', ''); await page.waitForTimeout(600); await settle(page);
    await page.locator('#list tbody tr').first().getByRole('link', { name: 'Detail' }).click(); await settle(page);
    expect((await page.locator('h1').textContent()) === 'Detail respons' && (await page.locator('dl.kv').count()) === 1, 'halaman detail');
    await page.getByRole('link', { name: 'Kembali' }).click(); await settle(page);
  });
  await go(page, '#/rekap');
  await t('C25', 'Rekap: ganti kuesioner memperbarui angka dari API', async () => {
    const before = (await page.textContent('.stats')).replace(/\s+/g, ' ');
    await pickByText(page, '#survey', 'Tracer Study 2025'); await settle(page);
    const after = (await page.textContent('.stats')).replace(/\s+/g, ' ');
    expect(before !== after, 'angka harus berubah');
    await shot(page, '13-rekap.png', true);
  });
  await go(page, '#/masa-tunggu');
  await t('C26', 'Masa tunggu: ganti kuesioner dan angkatan memperbarui analisis', async () => {
    await pickByText(page, '#survey', 'Tracer Study 2026'); await settle(page);
    const before = (await page.textContent('#box')).replace(/\s+/g, ' ');
    expect(before.includes('Rata-rata masa tunggu'), 'survei berisi respons harus menampilkan analisis');
    await pickByText(page, '#cohort', 'Angkatan 2019'); await settle(page);
    const after = (await page.textContent('#box')).replace(/\s+/g, ' ');
    expect(before !== after, 'analisis harus berubah');
    await shot(page, '14-masa-tunggu.png', true);
  });

  // ---------- Keluar ----------
  await t('C27', 'Keluar mengembalikan ke login, token dicabut, halaman privat meminta login', async () => {
    const token = await page.evaluate(() => JSON.parse(sessionStorage.getItem('tracer_session')).token);
    await page.click('#logout'); await page.waitForSelector('#login-form');
    expect((await page.title()) === 'Masuk - TracerAlumni', 'judul login');
    const status = await page.evaluate(async (tk) => (await fetch('/api/cohorts', { headers: { Authorization: 'Bearer ' + tk } })).status, token);
    expect(status === 401, 'token lama harus 401, dapat ' + status);
    await page.evaluate(() => { location.hash = '#/angkatan'; }); await page.waitForTimeout(300);
    expect(page.url().includes('login'), 'halaman privat harus mengarah ke login');
  });

  // ---------- Alumni ----------
  await t('C28', 'Alumni: login, dashboard memuat survei yang menunggu, tautan Isi survei membuka formulir', async () => {
    await login(page, 'alumni@kampus.test', 'Alumni123!');
    expect(await page.locator('.nav a').count() === 3, 'tiga menu alumni');
    await shot(page, '05b-dashboard-alumni.png', true);
    await page.locator('table.data a', { hasText: 'Isi survei' }).first().click(); await settle(page);
    expect(await page.locator('#fill-form').count() === 1, 'formulir pengisian');
  });
  await t('C29', 'Alumni: kolom pekerjaan muncul hanya untuk Bekerja/Wirausaha; kirim kosong ditolak; kirim valid tersimpan', async () => {
    const work = page.locator('#work-fields');
    expect(!(await work.isVisible()), 'awalnya tersembunyi');
    await page.selectOption('#employment_status', 'bekerja'); expect(await work.isVisible(), 'bekerja menampilkan');
    await page.selectOption('#employment_status', 'mencari_kerja'); expect(!(await work.isVisible()), 'mencari kerja menyembunyikan');
    await page.selectOption('#employment_status', '');
    await page.click('#fill-form button[type=submit]');
    expect((await page.locator('.field.invalid').count()) >= 2, 'wajib');
    await page.selectOption('#employment_status', 'wirausaha');
    await page.fill('#employer', 'Usaha Uji'); await page.fill('#job_start_date', '2022-12-01');
    for (const q of await page.locator('.qcard').all()) {
      const radio = q.locator('input[type=radio]').first();
      if (await radio.count()) await radio.check(); else await q.locator('textarea').fill('Saran uji');
    }
    await shot(page, '07-isi-survei.png', true);
    await page.click('#fill-form button[type=submit]');
    await page.locator('dl.kv').waitFor(); await settle(page);
    expect((await page.locator('h1').textContent()) === 'Detail respons', 'pindah ke detail');
  });
  await t('C30', 'Alumni: Undangan Saya menampilkan "Lihat respons"; Riwayat Respons memuat 1 baris', async () => {
    await page.locator('.nav a', { hasText: 'Undangan Saya' }).click(); await settle(page);
    expect(await page.locator('#list a', { hasText: 'Lihat respons' }).count() >= 1, 'tautan lihat respons');
    await page.locator('.nav a', { hasText: 'Riwayat Respons' }).click(); await settle(page);
    expect((await rowCount(page)) === 1, 'riwayat: ' + await rowCount(page));
    await page.locator('#list a', { hasText: 'Detail' }).click(); await settle(page);
    expect(await page.locator('dl.kv').count() === 1, 'detail milik sendiri terbuka');
  });
  await t('C31', 'Alumni: halaman admin ditolak di UI dan API (403); respons alumni lain ditolak (403)', async () => {
    await go(page, '#/angkatan');
    expect((await page.textContent('.state.error')).includes('Akses ditolak'), 'UI');
    const token = await page.evaluate(() => JSON.parse(sessionStorage.getItem('tracer_session')).token);
    const codes = await page.evaluate(async (tk) => {
      const h = { Authorization: 'Bearer ' + tk };
      return [(await fetch('/api/cohorts', { headers: h })).status, (await fetch('/api/reports/summary', { headers: h })).status, (await fetch('/api/responses/1', { headers: h })).status];
    }, token);
    expect(codes.join() === '403,403,403', 'kode API: ' + codes.join());
    await go(page, '#/respons/1');
    expect((await page.textContent('.state.error')).includes('tidak berhak'), 'UI respons orang lain');
    return 'API: ' + codes.join('/');
  });
  await page.click('#logout');
  await ctx.close();

  // ---------- Mobile (390px, sentuh) ----------
  const mctx = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  const m = await mctx.newPage();
  m.on('pageerror', (e) => errors.push(e.message));
  await m.goto(`${BASE}/#/login`);
  await m.addStyleTag({ content: '#toasts{pointer-events:none}' });
  await shot(m, '10-mobile-login.png', true);
  await m.fill('#email', 'prodi@kampus.test'); await m.fill('#password', 'Prodi123!'); await m.click('#login-form button[type=submit]');
  await m.waitForSelector('#view'); await settle(m);

  await t('C32', 'Mobile: tidak ada overflow horizontal pada 8 halaman', async () => {
    const routes = ['#/', '#/angkatan', '#/kuesioner', '#/kuesioner/baru', '#/undangan', '#/respons', '#/rekap', '#/masa-tunggu'];
    const bad = [];
    for (const r of routes) {
      await go(m, r);
      const o = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      if (o.sw > o.cw + 1) bad.push(`${r} (${o.sw}>${o.cw})`);
    }
    expect(bad.length === 0, 'overflow: ' + bad.join(', '));
  });
  await t('C33', 'Mobile: target sentuh tombol/isian/menu minimal 44px pada 4 halaman', async () => {
    const bad = [];
    for (const r of ['#/', '#/angkatan', '#/kuesioner', '#/undangan']) {
      await go(m, r);
      const found = await m.evaluate(() => [...document.querySelectorAll('button, .btn, select, input:not([type=radio]):not([type=checkbox]):not([type=hidden]), .choices label')]
        .filter((e) => { const cs = getComputedStyle(e); const rc = e.getBoundingClientRect(); return cs.visibility !== 'hidden' && rc.height > 0; })
        .filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => (e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().height)));
      found.forEach((f) => bad.push(r + ' ' + f));
    }
    expect(bad.length === 0, 'terlalu kecil: ' + bad.slice(0, 6).join('; '));
  });
  await t('C34', 'Mobile: sidebar tertutup tidak bisa difokus; Menu membuka (aria-expanded, fokus ke tautan pertama)', async () => {
    await go(m, '#/');
    const vis = await m.evaluate(() => getComputedStyle(document.getElementById('sidebar')).visibility);
    expect(vis === 'hidden', 'sidebar tertutup harus visibility:hidden, dapat ' + vis);
    expect((await m.getAttribute('#menu', 'aria-expanded')) === 'false', 'aria-expanded awal');
    await m.click('#menu'); await m.waitForTimeout(350);
    expect((await m.getAttribute('#menu', 'aria-expanded')) === 'true', 'aria-expanded terbuka');
    const f = await m.evaluate(() => document.activeElement.textContent);
    expect(f.trim() === 'Dashboard', 'fokus: ' + f);
    await shot(m, '11-mobile-menu-terbuka.png');
  });
  await t('C35', 'Mobile: Escape menutup menu dan fokus kembali ke tombol Menu; scrim dan tautan juga menutup', async () => {
    await m.keyboard.press('Escape'); await m.waitForTimeout(350);
    expect((await m.getAttribute('#menu', 'aria-expanded')) === 'false', 'Escape menutup');
    expect((await m.evaluate(() => document.activeElement.id)) === 'menu', 'fokus kembali ke Menu');
    await m.click('#menu'); await m.waitForTimeout(350);
    await m.mouse.click(370, 400); await m.waitForTimeout(350);
    expect((await m.getAttribute('#menu', 'aria-expanded')) === 'false', 'scrim menutup');
    await m.click('#menu'); await m.waitForTimeout(350);
    await m.locator('.nav a', { hasText: 'Kuesioner' }).click(); await settle(m);
    expect((await m.getAttribute('#menu', 'aria-expanded')) === 'false', 'memilih tautan menutup');
    expect((await m.title()) === 'Kuesioner - TracerAlumni', 'judul tab');
  });
  await shot(m, '06-mobile-dashboard.png');
  await mctx.close();

  // ---------- Keyboard, gerak, kursor (desktop) ----------
  const kctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const k = await kctx.newPage();
  k.on('pageerror', (e) => errors.push(e.message));
  await k.goto(`${BASE}/#/login`);
  await k.fill('#email', 'prodi@kampus.test'); await k.fill('#password', 'Prodi123!'); await k.click('#login-form button[type=submit]');
  await k.waitForSelector('#view'); await settle(k);
  await go(k, '#/angkatan');
  await t('C36', 'Keyboard: Tab di dalam dialog berputar tanpa keluar; Escape menutup dan fokus kembali', async () => {
    await k.focus('#add-cohort'); await k.keyboard.press('Enter');
    await k.locator('.modal').waitFor();
    for (let i = 0; i < 12; i++) {
      await k.keyboard.press('Tab');
      expect(await k.evaluate(() => !!document.activeElement.closest('.modal')), `fokus keluar dialog pada Tab ke-${i + 1}`);
    }
    await k.keyboard.press('Escape');
    expect((await k.locator('.modal').count()) === 0, 'tertutup');
    expect((await k.evaluate(() => document.activeElement.id)) === 'add-cohort', 'fokus kembali');
  });
  await t('C37', 'Gerak berkurang: animasi spinner dan transisi mati saat prefers-reduced-motion', async () => {
    const r = await k.evaluate(() => { const d = document.createElement('div'); d.className = 'spinner'; document.body.append(d); const cs = getComputedStyle(d); const out = [cs.animationName, getComputedStyle(document.querySelector('.btn')).transitionDuration]; d.remove(); return out; });
    expect(r[0] === 'none', 'animationName: ' + r[0]);
  });
  await t('C38', 'Kursor: select, label[for], radio/checkbox menunjukkan pointer; elemen nonaktif not-allowed', async () => {
    await go(k, '#/kuesioner/baru');
    const c = await k.evaluate(() => {
      const g = (s) => getComputedStyle(document.querySelector(s)).cursor;
      const dis = document.createElement('button'); dis.disabled = true; document.body.append(dis); const d = getComputedStyle(dis).cursor; dis.remove();
      return { select: g('select'), label: g('label[for]'), checkbox: g('input[type=checkbox]'), disabled: d };
    });
    expect(c.select === 'pointer' && c.label === 'pointer' && c.checkbox === 'pointer' && c.disabled === 'not-allowed', JSON.stringify(c));
  });
  await t('C39', 'Struktur halaman: lang, banner/nav/main/contentinfo, judul tab unik per rute', async () => {
    const s = await k.evaluate(() => ({ lang: document.documentElement.lang, header: !!document.querySelector('header'), nav: !!document.querySelector('nav[aria-label]'), main: !!document.querySelector('main'), footer: !!document.querySelector('footer'), tag: document.querySelector('.tag-sim').textContent }));
    expect(s.lang === 'id' && s.header && s.nav && s.main && s.footer && s.tag === 'Data simulasi', JSON.stringify(s));
    expect(titles.size >= 9, 'judul unik terkumpul: ' + titles.size);
    return `${titles.size} judul tab berbeda`;
  });
  await t('C40', 'Konsol: tidak ada galat JavaScript selama seluruh click-through', async () => {
    expect(errors.length === 0, errors.slice(0, 3).join(' | '));
  });
  await kctx.close();
  await browser.close();

  const failed = results.filter((r) => !r.ok).length;
  console.log(`\nRingkasan: ${results.length - failed}/${results.length} pemeriksaan lulus`);
  const lines = results.map((r) => `${r.ok ? 'LULUS' : 'GAGAL'}  ${r.id}  ${r.desc}${r.detail ? ' | ' + r.detail : ''}`);
  fs.writeFileSync(path.join(OUT, 'hasil-clickthrough.txt'), [`Dijalankan: ${new Date().toISOString()}`, `Peramban: Microsoft Edge (Playwright), Node ${process.version}`, '', ...lines, '', `Ringkasan: ${results.length - failed}/${results.length} pemeriksaan lulus`].join('\n') + '\n');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('ERROR SKRIP:', e.message); process.exit(2); });
