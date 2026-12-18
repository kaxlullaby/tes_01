// Alur utama prototipe (PRD bagian 3) dijalankan lewat antarmuka sungguhan dengan Playwright (Edge).
// Prasyarat: backend berjalan di http://localhost:3000 dengan data seed segar (npm run reset-db).
const path = require('node:path');
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const OUT = path.join(__dirname, '..', 'evidence', 'prototype');
const log = [];
const step = (name, ok, detail = '') => { log.push({ name, ok, detail }); console.log(`${ok ? 'LULUS' : 'GAGAL'}  ${name}${detail ? ' - ' + detail : ''}`); };

async function login(page, email, password) {
  await page.goto(`${BASE}/#/login`);
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.click('button[type=submit]');
  await page.waitForSelector('#view');
}
const shot = async (page, name, full = true) => { await page.evaluate(() => document.querySelectorAll('.toast').forEach((t) => t.remove())); await page.screenshot({ path: path.join(OUT, name), fullPage: full }); };
const iso = (d) => d.toISOString().slice(0, 10);

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // 1. Prodi login
  await page.goto(`${BASE}/#/login`);
  await shot(page, '01-login.png');
  await login(page, 'prodi@kampus.test', 'Prodi123!');
  await page.waitForSelector('.stats');
  step('1. Prodi login dan melihat dashboard', (await page.textContent('h1')) === 'Dashboard');
  await shot(page, '02-dashboard-prodi.png');

  // 2. Prodi menyiapkan kuesioner + periode, membuka survei, lalu mengundang angkatan 2022
  const today = new Date(); const end = new Date(today.getTime() + 30 * 86400000);
  const title = `Tracer Study Prototipe ${Date.now() % 100000}`;
  await page.goto(`${BASE}/#/kuesioner/baru`);
  await page.fill('#title', title);
  await page.fill('#description', 'Survei uji alur prototipe.');
  await page.fill('#start_date', iso(today));
  await page.fill('#end_date', iso(end));
  await page.fill('[name=q_text]', 'Seberapa relevan kuliah dengan pekerjaan Anda?');
  await page.click('#add-q');
  await page.locator('[name=q_text]').nth(1).fill('Saran untuk program studi');
  await page.locator('[name=q_type]').nth(1).selectOption('text');
  await page.locator('[name=q_required]').nth(1).uncheck();
  await shot(page, '03-kuesioner-form.png');
  await page.click('button[type=submit]');
  await page.waitForSelector('table.data');
  step('2a. Kuesioner dibuat (draf)', await page.locator('tr', { hasText: title }).count() === 1);
  await page.locator('tr', { hasText: title }).getByRole('button', { name: 'Buka survei' }).click();
  await page.waitForSelector(`tr:has-text("${title}") .badge.ok`);
  step('2b. Survei dibuka', true);
  await shot(page, '04-kuesioner-list.png');

  await page.goto(`${BASE}/#/undangan`);
  await page.waitForSelector('#survey_id option:nth-child(2)', { state: 'attached' });
  await page.selectOption('#survey_id', { label: title });
  await page.selectOption('#cohort_id', { label: 'Angkatan 2022 (8 alumni)' });
  await page.click('#inv-form button[type=submit]');
  const t = page.locator('.toast', { hasText: 'undangan terkirim' });
  await t.waitFor();
  step('2c. Undangan dikirim ke angkatan 2022', (await t.textContent()).includes('8 undangan terkirim'), await t.textContent());
  await page.waitForTimeout(400);
  await shot(page, '05-undangan-prodi.png');

  // 3. Alumni login & melihat undangan
  await page.click('#logout');
  await page.waitForSelector('#login-form');
  await login(page, 'alumni@kampus.test', 'Alumni123!');
  await page.waitForSelector('table.data');
  step('3. Alumni menerima undangan di dashboard', await page.locator('tr', { hasText: title }).count() === 1);
  await shot(page, '06-dashboard-alumni.png');

  // 4. Alumni mengisi survei. Tab kedua dimuat lebih dulu untuk mensimulasikan pengiriman ganda.
  const page2 = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await login(page2, 'alumni@kampus.test', 'Alumni123!');
  await page.locator('tr', { hasText: title }).getByRole('link', { name: 'Isi survei' }).click();
  await page.waitForSelector('#fill-form');
  const fillUrl = page.url();
  await page2.goto(fillUrl);
  await page2.waitForSelector('#fill-form');

  // 4a. validasi: kirim kosong
  await page.click('#fill-form button[type=submit]');
  step('4a. Validasi formulir menandai kolom wajib', await page.locator('.field.invalid').count() > 0);
  await shot(page, '07-isi-survei-validasi.png');

  await page.selectOption('#employment_status', 'bekerja');
  await page.fill('#employer', 'PT Contoh Fiktif');
  await page.fill('#job_start_date', '2022-12-01');
  await page.locator('.qcard').first().locator('input[type=radio][value="4"]').check();
  await page.locator('.qcard').nth(1).locator('textarea').fill('Tambah kelas proyek.');
  await shot(page, '08-isi-survei-terisi.png');
  await page.click('#fill-form button[type=submit]');
  await page.waitForSelector('dl.kv');
  step('4b/5. Respons valid tersimpan dan detailnya tampil', (await page.textContent('h1')) === 'Detail respons');
  await shot(page, '09-respons-berhasil.png');

  // 7. Respons kedua pada periode yang sama ditolak
  await page2.selectOption('#employment_status', 'bekerja');
  await page2.locator('.qcard').first().locator('input[type=radio][value="5"]').check();
  await page2.click('#fill-form button[type=submit]');
  await page2.waitForSelector('#fill-alert:not([hidden])');
  const msg = await page2.textContent('#fill-alert');
  step('7. Respons kedua pada periode sama ditolak (409)', msg.includes('sudah mengisi'), msg);
  await shot(page2, '10-respons-ganda-ditolak.png', false);
  await page2.context().close();

  // Alumni tidak dapat membuka halaman admin
  await page.goto(`${BASE}/#/angkatan`);
  await page.waitForSelector('.state.error');
  step('Alumni ditolak membuka halaman admin', (await page.textContent('.state.error')).includes('Akses ditolak'));
  await shot(page, '11-akses-ditolak.png', false);

  // 6. Prodi melihat hasil per angkatan
  await page.click('#logout');
  await page.waitForSelector('#login-form');
  await login(page, 'prodi@kampus.test', 'Prodi123!');
  await page.goto(`${BASE}/#/respons`);
  await page.waitForSelector('table.data');
  await page.selectOption('#f-survey', { label: title });
  await page.waitForSelector('tbody tr');
  step('6a. Prodi melihat respons survei baru', await page.locator('tbody tr').count() === 1);
  await shot(page, '12-respons-prodi.png');
  await page.goto(`${BASE}/#/rekap`);
  await page.waitForSelector('.stats');
  await page.selectOption('#survey', { label: title });
  await page.waitForSelector(`tr:has-text("2022") .progress`);
  const row = (await page.locator('tr', { hasText: /^2022/ }).first().innerText()).replace(/\s+/g, ' ');
  step('6b. Rekap angkatan 2022: 8 diundang, 1 mengisi', /8\s+1\s+7/.test(row), row);
  await shot(page, '13-rekap.png');
  await page.goto(`${BASE}/#/masa-tunggu`);
  await page.waitForSelector('.stats');
  await shot(page, '14-masa-tunggu.png');
  await page.goto(`${BASE}/#/angkatan`);
  await page.waitForSelector('table.data');
  await shot(page, '15-angkatan.png');

  // Tampilan mobile
  await page.setViewportSize({ width: 390, height: 800 });
  await page.waitForTimeout(500);
  await page.goto(`${BASE}/#/`);
  await page.waitForSelector('.stats');
  await shot(page, '16-mobile-dashboard.png', false);
  await page.click('#menu');
  await page.waitForTimeout(500);
  await shot(page, '17-mobile-menu.png', false);

  step('Tidak ada galat JavaScript di konsol', errors.length === 0, errors.join('; '));
  await browser.close();
  const failed = log.filter((l) => !l.ok).length;
  console.log(`\nRingkasan: ${log.length - failed}/${log.length} langkah lulus`);
  const lines = log.map((l) => `${l.ok ? 'LULUS' : 'GAGAL'}  ${l.name}${l.detail ? ' | ' + l.detail : ''}`);
  require('node:fs').writeFileSync(path.join(OUT, 'hasil-alur-prototipe.txt'), [`Dijalankan: ${new Date().toISOString()}`, `Peramban: Microsoft Edge (Playwright), Node ${process.version}`, '', ...lines, '', `Ringkasan: ${log.length - failed}/${log.length} langkah lulus`].join('\n') + '\n');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('ERROR SKRIP:', e.message); process.exit(2); });
