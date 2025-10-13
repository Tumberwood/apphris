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

  const start_date = data.start_date ? moment(data.start_date, 'DD MMM YYYY').format('YYYY-MM-DD') : null;
  const end_date   = data.end_date   ? moment(data.end_date, 'DD MMM YYYY').format('YYYY-MM-DD') : null;

  let where = '';
  if (data.is_active) {
    where = ` AND a.is_active IN (${data.is_active})`;
  }

  const rows = await queryAsync(
    `SELECT 
      a.* ,
      b.nama driver,
      c.nopol,
      DATE_FORMAT(tglsj, "%d %b %Y") tglsj
    FROM apix_jadwalmuat a
    LEFT JOIN apix_m_driver b on b.id = a.id_apix_m_driver
    LEFT JOIN apix_m_kendaraan c on c.id = a.id_apix_m_kendaraan
    WHERE 1 ${where}` +
    (start_date && end_date ? ` AND tglsj BETWEEN ? AND ?` : '') +
    ` ORDER BY a.id ASC`,
    start_date && end_date ? [start_date, end_date] : []
  );

  return { apix_jadwalmuat_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM apix_jadwalmuat WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data, userId) => {
  var { start_at} = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    nosj: data.nosj,
    keterangan: data.keterangan,
    id_apix_m_driver: data.id_apix_m_driver,
    id_apix_m_kendaraan: data.id_apix_m_kendaraan,
    tglsj: moment(data.tglsj, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  const result = await queryAsync(`INSERT INTO apix_jadwalmuat SET ?`, [insert_data]);
  const insertId = result.insertId;

  return { id: result.insertId, table: 'apix_jadwalmuat' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    nosj: data.nosj,
    keterangan: data.keterangan,
    id_apix_m_driver: data.id_apix_m_driver,
    tglsj: moment(data.tglsj, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE apix_jadwalmuat SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  
  return { id, table: 'apix_jadwalmuat' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM apix_jadwalmuat WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE apix_jadwalmuat SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'apix_jadwalmuat' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE apix_jadwalmuat SET is_active = 1 WHERE id = ?', [id]);
};