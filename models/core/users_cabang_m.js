const db = require('../../utils/db');
const { getUserId } = require('../../utils/asyncContext');  // ambil id_users

// Helper Promise wrapper
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

exports.getData = async ({ id_header, is_active }) => {
  if (is_active) {
    where = `WHERE a.is_active IN (${is_active})`;
  }
  const sql = `
    SELECT 
      a.* ,
      b.nama cabang
    FROM users_cabang_m  a
    Left join cabang_m b on b.id = a.id_cabang_m
    ${where} AND id_users = ? 
    ORDER BY a.id ASC
  `;

  const rows = await queryAsync(sql, [id_header]);

  return { users_cabang_m: rows };
};


// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM users_cabang_m WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data) => {
  var { id_users, start_at, id_cabang_m, keterangan} = data;
  const userId = getUserId() || 0;
  const result = await queryAsync(
    'INSERT INTO users_cabang_m (created_by, id_users, start_at, id_cabang_m, keterangan) VALUES (?,?,?,?,?)',
    [userId, id_users, start_at, id_cabang_m, keterangan]
  );
  return { id: result.insertId, table: 'users_cabang_m' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { id_users, start_at, id_cabang_m, keterangan} = data;
  await queryAsync(
    'UPDATE users_cabang_m SET id_users = ?, start_at = ?, id_cabang_m = ?, keterangan = ? WHERE id = ?',
    [id_users, start_at, id_cabang_m, keterangan, id]
  );
  return { id, table: 'users_cabang_m' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM users_cabang_m WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE users_cabang_m SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'users_cabang_m' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE users_cabang_m SET is_active = 1 WHERE id = ?', [id]);
};
