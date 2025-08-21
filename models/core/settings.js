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
exports.getData = async () => {
  const rows = await queryAsync('SELECT * FROM settings WHERE is_active = 1 ORDER BY id ASC');
  return { settings_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM settings WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru dan generate max_failed_login otomatis
exports.insertData = async (data) => {
  const { start_at, max_failed_login, nama, blokir_login } = data;

  // 1. Insert data dulu
  const result = await queryAsync(
    'INSERT INTO settings (start_at, max_failed_login, nama, blokir_login) VALUES (?,?,?,?)',
    [start_at, max_failed_login || '', nama, blokir_login]
  );
  const insertId = result.insertId;
  
  // 2. Generate max_failed_login otomatis setelah insert
  try {
    const generator = new CodeGenerator('settings'); // cukup nama tabel
    await generator.generate(insertId, { state: 1 });
  } catch (err) {
    console.error('Generate max_failed_login gagal:', err);
  }

  // Kembalikan ID insert saja
  return insertId;
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  const { start_at, max_failed_login, nama, blokir_login } = data;
  await queryAsync(
    'UPDATE settings SET start_at = ?, max_failed_login = ?, nama = ?, blokir_login = ? WHERE id = ?',
    [start_at, max_failed_login, nama, blokir_login, id]
  );
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM settings WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE settings SET is_active = 0 WHERE id = ?', [id]);
};
