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
    a.*,
    atasan.nama atasan
  FROM level_m a
  LEFT JOIN level_m atasan on atasan.id = a.id_level_m_atasan
  ${where}
  ORDER BY a.id ASC
  `);
  return { level_m_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM level_m WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru dan generate kode otomatis
exports.insertData = async (data, userId) => {
  var { start_at, urutan, kode, nama, keterangan, id_level_m_atasan } = data;

  // 1. Insert data dulu
  const result = await queryAsync(
    'INSERT INTO level_m (created_by, start_at, urutan, kode, nama, keterangan, id_level_m_atasan) VALUES (?,?,?,?,?,?,?)',
    [userId, start_at, urutan, kode || '', nama, keterangan, id_level_m_atasan]
  );
  const insertId = result.insertId;
  
  // 2. Generate kode otomatis setelah insert
  try {
    const generator = new CodeGenerator('level_m'); // cukup nama tabel
    await generator.generate(insertId, { state: 1 }); // state 1 itu untuk generate kode | state 0 tidak generate kode atau bisa hapus saja coding generate codenya
  } catch (err) {
    console.error('Generate kode gagal:', err);
  }

  return { id: result.insertId, table: 'level_m' };
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at, urutan, kode, nama, keterangan, id_level_m_atasan } = data;
  
  await queryAsync(
    'UPDATE level_m SET start_at = ?, urutan = ?, kode = ?, nama = ?, keterangan = ?, id_level_m_atasan = ? WHERE id = ?',
    [start_at, urutan, kode, nama, keterangan, id_level_m_atasan, id]
  );
  return { id, table: 'level_m' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM level_m WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE level_m SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'level_m' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE level_m SET is_active = 1 WHERE id = ?', [id]);
};