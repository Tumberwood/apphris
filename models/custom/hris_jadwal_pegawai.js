const db = require('../../utils/db');
const moment = require('moment');
const PDFDocument = require('pdfkit');
const { getUserId, hakakses_user } = require('../../utils/asyncContext');  // ambil id_users
const { sendEmail } = require('../../utils/mailer');
const { sendWhatsapp } = require("../../utils/fonnte");
const QRCode = require('qrcode');
const CodeGenerator = require('../../utils/generateCode');

// Helper Promise wrapper
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

exports.getData = async (data = {}) => {
  const hakakses = await hakakses_user() || [];  // <-- pakai nama lain
  // console.log(hakakses);
  
  let where = '';
  if (data.is_active) {
    where = ` AND a.is_active IN (${data.is_active})`;
  }

  const rows = await queryAsync(
    `SELECT 
      a.*,
      DATE_FORMAT(tanggal_awal, "%d %b %Y") tanggal_awal, 
      DATE_FORMAT(tanggal_akhir, "%d %b %Y") tanggal_akhir, 
      b.nama pola_shift,
      c.kode nrp,
      c.nama pegawai
    FROM hris_jadwal_pegawai a
    LEFT JOIN hris_pola_shift b on b.id = id_hris_pola_shift
    LEFT JOIN pegawai_m c on c.id = id_pegawai_m
    WHERE 1 ${where}
    ORDER BY a.id ASC`
  );

  return { hris_jadwal_pegawai_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM hris_jadwal_pegawai WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data, userId) => {
  var { start_at} = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    id_hris_pola_shift: data.id_hris_pola_shift,
    id_pegawai_m: data.id_pegawai_m,
    siklus: data.siklus,
    keterangan: data.keterangan,
    tanggal_awal: moment(data.tanggal_awal, 'DD MMM YYYY').format('YYYY-MM-DD'),
    tanggal_akhir: moment(data.tanggal_akhir, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  const result = await queryAsync(`INSERT INTO hris_jadwal_pegawai SET ?`, [insert_data]);
  const insertId = result.insertId;

  // 2. Generate kode otomatis setelah insert
  try {
    const generator = new CodeGenerator('hris_jadwal_pegawai'); // cukup nama tabel
    await generator.generate(insertId, { state: 1 }); // state 1 itu untuk generate kode | state 0 tidak generate kode atau bisa hapus saja coding generate codenya
  } catch (err) {
    console.error('Generate kode gagal:', err);
  }

  return { id: result.insertId, table: 'hris_jadwal_pegawai' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    id_hris_pola_shift: data.id_hris_pola_shift,
    id_pegawai_m: data.id_pegawai_m,
    siklus: data.siklus,
    keterangan: data.keterangan,
    tanggal_awal: moment(data.tanggal_awal, 'DD MMM YYYY').format('YYYY-MM-DD'),
    tanggal_akhir: moment(data.tanggal_akhir, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE hris_jadwal_pegawai SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  
  return { id, table: 'hris_jadwal_pegawai' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM hris_jadwal_pegawai WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE hris_jadwal_pegawai SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'hris_jadwal_pegawai' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE hris_jadwal_pegawai SET is_active = 1 WHERE id = ?', [id]);
};

// select2_hris_jadwal_pegawai
exports.select2_hris_jadwal_pegawai = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.id,
      CONCAT(a.nama) nama
    FROM hris_jadwal_pegawai a
    WHERE a.is_active = 1
    ORDER BY a.nama ASC
  `);
  return { select2_hris_jadwal_pegawai: rows };
};