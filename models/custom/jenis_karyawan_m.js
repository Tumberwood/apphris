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
  FROM jenis_karyawan_m a
  ${where}
  ORDER BY a.id ASC
  `);
  return { jenis_karyawan_m_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM jenis_karyawan_m WHERE id = ?', [id]);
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
    is_uang_makan: data.is_uang_makan,
    keterangan: data.keterangan,
  };

  const result = await queryAsync(`INSERT INTO jenis_karyawan_m SET ?`, [insert_data]);
  const insertId = result.insertId;
  
  return { id: result.insertId, table: 'jenis_karyawan_m' };
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    nama: data.nama,
    is_uang_makan: data.is_uang_makan,
    keterangan: data.keterangan,
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE jenis_karyawan_m SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  return { id, table: 'jenis_karyawan_m' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM jenis_karyawan_m WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE jenis_karyawan_m SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'jenis_karyawan_m' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE jenis_karyawan_m SET is_active = 1 WHERE id = ?', [id]);
};

//SELECT2