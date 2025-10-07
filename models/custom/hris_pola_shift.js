const db = require('../../utils/db');
const moment = require('moment');
const PDFDocument = require('pdfkit');
const { getUserId, hakakses_user } = require('../../utils/asyncContext');  // ambil id_users
const { sendEmail } = require('../../utils/mailer');
const { sendWhatsapp } = require("../../utils/fonnte");
const QRCode = require('qrcode');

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
    where = ` AND is_active IN (${data.is_active})`;
  }

  const rows = await queryAsync(
    `SELECT 
      * 
    FROM hris_pola_shift 
    WHERE 1 ${where}
    ORDER BY id ASC`
  );

  return { hris_pola_shift_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM hris_pola_shift WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data, userId) => {
  var { start_at} = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    kode: data.kode,
    nama: data.nama,
    keterangan: data.keterangan,
  };

  const result = await queryAsync(`INSERT INTO hris_pola_shift SET ?`, [insert_data]);
  const insertId = result.insertId;

  return { id: result.insertId, table: 'hris_pola_shift' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    kode: data.kode,
    nama: data.nama,
    keterangan: data.keterangan,
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE hris_pola_shift SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  
  return { id, table: 'hris_pola_shift' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM hris_pola_shift WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE hris_pola_shift SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'hris_pola_shift' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE hris_pola_shift SET is_active = 1 WHERE id = ?', [id]);
};

// select2_hris_pola_shift
exports.select2_hris_pola_shift = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.id,
      CONCAT(a.nama) nama
    FROM hris_pola_shift a
    WHERE a.is_active = 1
    ORDER BY a.nama ASC
  `);
  return { select2_hris_pola_shift: rows };
};