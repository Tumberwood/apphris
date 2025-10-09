const db = require('../../utils/db');
const moment = require('moment');
const { getUserId } = require('../../utils/asyncContext');  // ambil id_users
const CodeGenerator = require('../../utils/generateCode');   // pastikan path benar

// Helper Promise wrapper
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

// Ambil semua data aktif
exports.getData = async (data = {}) => {
  let where = '';
  if (data.is_active) {
    where = `WHERE a.is_active IN (${data.is_active})`;
  }

  const rows = await queryAsync(`
  SELECT 
    a.*,
    lokasi_kerja_m.nama lokasi_kerja,
    DATE_FORMAT(a.tanggal, "%d %b %Y") tanggal
  FROM hris_hari_libur a
  LEFT JOIN lokasi_kerja_m on lokasi_kerja_m.id = a.id_lokasi_kerja_m
  ${where}
  ORDER BY a.id ASC
  `);
  return { hris_hari_libur_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM hris_hari_libur WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru dan generate kode otomatis
exports.insertData = async (data, userId) => {
  var { start_at} = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    nama: data.nama,
    nominal: data.nominal,
    id_lokasi_kerja_m: data.id_lokasi_kerja_m,
    tanggal: moment(data.tanggal, 'DD MMM YYYY').format('YYYY-MM-DD'),
    keterangan: data.keterangan,
  };

  const result = await queryAsync(`INSERT INTO hris_hari_libur SET ?`, [insert_data]);
  const insertId = result.insertId;
  
  return { id: result.insertId, table: 'hris_hari_libur' };
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    nama: data.nama,
    nominal: data.nominal,
    id_lokasi_kerja_m: data.id_lokasi_kerja_m,
    tanggal: moment(data.tanggal, 'DD MMM YYYY').format('YYYY-MM-DD'),
    keterangan: data.keterangan,
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE hris_hari_libur SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  return { id, table: 'hris_hari_libur' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM hris_hari_libur WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE hris_hari_libur SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'hris_hari_libur' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE hris_hari_libur SET is_active = 1 WHERE id = ?', [id]);
};

//SELECT2

// select2_hris_hari_libur
exports.select2_hris_hari_libur = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.id,
      CONCAT(a.nama) nama
    FROM hris_hari_libur a
    WHERE a.is_active = 1
    ORDER BY a.nama ASC
  `);
  return { select2_hris_hari_libur: rows };
};