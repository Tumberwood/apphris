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

exports.getData = async ({ id_header }) => {

  const sql = `
    SELECT * 
    FROM menus_detail 
    WHERE is_active = 1 AND id_menus = ? 
    ORDER BY id ASC
  `;

  const rows = await queryAsync(sql, [id_header]);

  return { menus_detail: rows };
};


// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM menus_detail WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data) => {
  const { id_menus, keterangan, nama } = data;
  const result = await queryAsync(
    'INSERT INTO menus_detail (id_menus, keterangan, nama) VALUES (?,?,?)',
    [id_menus, keterangan, nama]
  );
  return result.insertId; // insertId ini akan ada dari mysql
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  const { id_menus, keterangan, nama } = data;
  await queryAsync(
    'UPDATE menus_detail SET id_menus = ?, keterangan = ?, nama = ? WHERE id = ?',
    [id_menus, keterangan, nama, id]
  );
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM menus_detail WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE menus_detail SET is_active = 0 WHERE id = ?', [id]);
};
