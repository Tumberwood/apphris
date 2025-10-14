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
  const hakakses = await hakakses_user() || []; 

  const sql = `
    SELECT
      a.id,
      DATE_FORMAT(tglsj, "%d %b %Y") tglsj,
      b.nosj,
      c.nama driver,
      d.nopol,
      b.keterangan,
      a.tahapan,
      a.status,
      a.dilakukanoleh,
      DATE_FORMAT(tgljamtahapan, "%d %b %Y %H:%i:%s") tgljamtahapan,
      a.keterangan,
      a.diterimaoleh
    FROM apix_jadwalmuat_tracker a
    LEFT JOIN apix_jadwalmuat b ON b.id = a.id_apix_jadwalmuat
    LEFT JOIN apix_m_driver c ON c.id = b.id_apix_m_driver
    LEFT JOIN apix_m_kendaraan d ON d.id = b.id_apix_m_kendaraan
    WHERE a.is_active = 1 AND b.is_active = 1
  `;

  const rows = await queryAsync(sql);

  return { apix_lap_tracker_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM apix_jadwalmuat_tracker WHERE id = ?', [id]);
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
  };

  const result = await queryAsync(`INSERT INTO apix_jadwalmuat_tracker SET ?`, [insert_data]);
  const insertId = result.insertId;

  // 2. Generate kode otomatis setelah insert
  try {
    const generator = new CodeGenerator('apix_jadwalmuat_tracker'); // cukup nama tabel
    await generator.generate(insertId, { state: 1 }); // state 1 itu untuk generate kode | state 0 tidak generate kode atau bisa hapus saja coding generate codenya
  } catch (err) {
    console.error('Generate kode gagal:', err);
  }

  return { id: result.insertId, table: 'apix_jadwalmuat_tracker' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    id_hris_pola_shift: data.id_hris_pola_shift,    keterangan: data.keterangan,    keterangan: data.keterangan,
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE apix_jadwalmuat_tracker SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  
  return { id, table: 'apix_jadwalmuat_tracker' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM apix_jadwalmuat_tracker WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE apix_jadwalmuat_tracker SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'apix_jadwalmuat_tracker' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE apix_jadwalmuat_tracker SET is_active = 1 WHERE id = ?', [id]);
};
