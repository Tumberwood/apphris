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
  FROM status_m a
  ${where}
  ORDER BY a.id ASC
  `);
  return { status_m_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM status_m WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru dan generate kode otomatis
exports.insertData = async (data, userId) => {
  var { start_at, nama, keterangan } = data;

  // 1. Insert data dulu
  const result = await queryAsync(
    'INSERT INTO status_m (created_by, start_at, nama, keterangan) VALUES (?,?,?,?)',
    [userId, start_at || '', nama, keterangan]
  );
  const insertId = result.insertId;
  
  return { id: result.insertId, table: 'status_m' };
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at, nama, keterangan } = data;
  
  await queryAsync(
    'UPDATE status_m SET start_at = ?, nama = ?, keterangan = ? WHERE id = ?',
    [start_at, nama, keterangan, id]
  );
  return { id, table: 'status_m' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM status_m WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE status_m SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'status_m' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE status_m SET is_active = 1 WHERE id = ?', [id]);
};

//SELECT2