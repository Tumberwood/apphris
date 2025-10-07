const db = require('../../utils/db');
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
    a.*
  FROM hris_shift_m a
  ${where}
  ORDER BY a.id ASC
  `);
  return { hris_shift_m_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM hris_shift_m WHERE id = ?', [id]);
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
    kode: data.kode,
    jam_awal: data.jam_awal,
    jam_akhir: data.jam_akhir,
    jam_awal_istirahat: data.jam_awal_istirahat,
    jam_akhir_istirahat: data.jam_akhir_istirahat,
    menit_toleransi_awal_in: data.menit_toleransi_awal_in,
    menit_toleransi_akhir_in: data.menit_toleransi_akhir_in,
    menit_toleransi_awal_out: data.menit_toleransi_awal_out,
    menit_toleransi_akhir_out: data.menit_toleransi_akhir_out,
    keterangan: data.keterangan,
  };

  const result = await queryAsync(`INSERT INTO hris_shift_m SET ?`, [insert_data]);
  const insertId = result.insertId;
  
  return { id: result.insertId, table: 'hris_shift_m' };
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    nama: data.nama,
    kode: data.kode,
    jam_awal: data.jam_awal,
    jam_akhir: data.jam_akhir,
    jam_awal_istirahat: data.jam_awal_istirahat,
    jam_akhir_istirahat: data.jam_akhir_istirahat,
    menit_toleransi_awal_in: data.menit_toleransi_awal_in,
    menit_toleransi_akhir_in: data.menit_toleransi_akhir_in,
    menit_toleransi_awal_out: data.menit_toleransi_awal_out,
    menit_toleransi_akhir_out: data.menit_toleransi_akhir_out,
    keterangan: data.keterangan,
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE hris_shift_m SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  return { id, table: 'hris_shift_m' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM hris_shift_m WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE hris_shift_m SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'hris_shift_m' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE hris_shift_m SET is_active = 1 WHERE id = ?', [id]);
};

//SELECT2

// select2_hris_shift_m
exports.select2_hris_shift_m = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.id,
      CONCAT(a.nama) nama
    FROM hris_shift_m a
    WHERE a.is_active = 1
    ORDER BY a.nama ASC
  `);
  return { select2_hris_shift_m: rows };
};