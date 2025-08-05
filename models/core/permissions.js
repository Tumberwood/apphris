const db = require('../../utils/db');

// Ambil semua menu
exports.getMenus = (callback) => {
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

// Ambil 1 menu by ID
exports.getMenuById = async (id) => {
  const [rows] = await db.execute('SELECT * FROM permissions WHERE id = ?', [id]);
  return rows[0];
};

// Simpan menu baru
exports.insertMenu = async (menu) => {
  const { nama } = menu;
  await db.execute(
    'INSERT INTO permissions (nama) VALUES (?)',
    [nama]
  );
};

// Update menu
exports.updateMenu = async (id, menu) => {
  const { nama } = menu;
  await db.execute(
    'UPDATE permissions SET nama = ? WHERE id = ?',
    [nama, id]
  );
};

// Hapus menu
exports.deleteMenu = async (id) => {
  await db.execute('DELETE FROM permissions WHERE id = ?', [id]);
};
