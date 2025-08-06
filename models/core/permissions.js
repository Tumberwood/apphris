const db = require('../../utils/db');

// Ambil semua menu
exports.getpermissions = (callback) => {
  const query = 'SELECT * FROM permissions WHERE is_active = 1 ORDER BY id ASC';
  console.log('MENJALANKAN QUERY:', query);
  db.query(query, (err, results) => {
    if (err) {
      console.error('QUERY ERROR:', err);
    } else {
      console.log('HASIL QUERY:', results);
    }
    callback(err, results);
  });
};

// Ambil menu is_need_login = 1
exports.getPagesNeedLogin = async () => {
  const query = 'SELECT * FROM permissions WHERE is_active = 1 ORDER BY id ASC';
  const results = await queryAsync(query);
  return results;
};


// Helper Promise wrapper
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

// Ambil semua menu aktif
exports.getData = async () => {
  const rows = await queryAsync('SELECT * FROM permissions WHERE is_active = 1 ORDER BY id ASC');
  return { permissions_table: rows };
};

// Ambil satu menu untuk edit
exports.getMenuById = async (id) => {
  const rows = await queryAsync('SELECT * FROM permissions WHERE id = ?', [id]);
  return rows[0];
};

// Insert menu baru
exports.insertMenu = async (menu) => {
  const { nama } = menu;
  const result = await queryAsync(
    'INSERT INTO permissions (nama) VALUES (?)',
    [nama]
  );
  return result.insertId; // insertId ini akan ada dari mysql
};


// Update menu yang sudah ada
exports.updateMenu = async (id, menu) => {
  const { nama } = menu;
  await queryAsync(
    'UPDATE permissions SET nama = ? WHERE id = ?',
    [nama, id]
  );
};

// Hapus menu permanen
exports.deleteMenu = async (id) => {
  await queryAsync('DELETE FROM permissions WHERE id = ?', [id]);
};

// Nonaktifkan menu (ubah is_active jadi 0)
exports.nonaktifMenu = async (id) => {
  await queryAsync('UPDATE permissions SET is_active = 0 WHERE id = ?', [id]);
};
