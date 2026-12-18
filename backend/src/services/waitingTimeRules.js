const { monthsBetween } = require('../utils/dates');

/*
 Aturan masa tunggu kerja (satu-satunya tempat aturan ini didefinisikan):
  - mencari_kerja          -> kategori "belum_bekerja"; TIDAK dihitung (bukan 0 bulan)
  - studi_lanjut           -> kategori "studi_lanjut"; tidak relevan untuk masa tunggu kerja
  - bekerja/wirausaha tanpa tanggal mulai -> "tidak_ada_data"; tidak dihitung
  - bekerja/wirausaha, mulai kerja <= tanggal lulus -> "sebelum_lulus"; masa tunggu = 0 bulan (dihitung)
  - bekerja/wirausaha, mulai kerja > tanggal lulus  -> "menunggu"; masa tunggu = selisih bulan penuh
*/
function classify(response, graduationDate) {
  const { employment_status: status, job_start_date: start } = response;
  if (status === 'mencari_kerja') return { category: 'belum_bekerja', months: null };
  if (status === 'studi_lanjut') return { category: 'studi_lanjut', months: null };
  if (!start) return { category: 'tidak_ada_data', months: null };
  if (start <= graduationDate) return { category: 'sebelum_lulus', months: 0 };
  return { category: 'menunggu', months: monthsBetween(graduationDate, start) };
}

const BUCKETS = [
  { key: 'sebelum_lulus', label: 'Sebelum / saat lulus', test: (c, m) => c === 'sebelum_lulus' },
  { key: '0-3', label: '0-3 bulan setelah lulus', test: (c, m) => c === 'menunggu' && m <= 3 },
  { key: '4-6', label: '4-6 bulan', test: (c, m) => c === 'menunggu' && m >= 4 && m <= 6 },
  { key: '7-12', label: '7-12 bulan', test: (c, m) => c === 'menunggu' && m >= 7 && m <= 12 },
  { key: '>12', label: 'Lebih dari 12 bulan', test: (c, m) => c === 'menunggu' && m > 12 },
];

const round1 = (n) => Math.round(n * 10) / 10;

function median(sorted) {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function summarize(items) {
  const counted = items.filter((i) => i.months !== null).map((i) => i.months).sort((a, b) => a - b);
  return {
    count: counted.length,
    average: counted.length ? round1(counted.reduce((s, n) => s + n, 0) / counted.length) : null,
    median: counted.length ? median(counted) : null,
    min: counted.length ? counted[0] : null,
    max: counted.length ? counted[counted.length - 1] : null,
  };
}

module.exports = { classify, summarize, BUCKETS, round1 };
