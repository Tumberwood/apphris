const db = require('../../utils/db');

// Ambil semua menu
exports.getMenus = (callback) => {
  const query = 'SELECT * FROM menus WHERE is_active = 1 ORDER BY id ASC';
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
  const [rows] = await db.execute('SELECT * FROM menus WHERE id = ?', [id]);
  return rows[0];
};

// Simpan menu baru
exports.insertMenu = async (menu) => {
  const { title, link, icon, is_active } = menu;
  await db.execute(
    'INSERT INTO menus (title, link, icon, is_active) VALUES (?, ?, ?, ?)',
    [title, link, icon || null, is_active ? 1 : 0]
  );
};

// Update menu
exports.updateMenu = async (id, menu) => {
  const { title, link, icon, is_active } = menu;
  await db.execute(
    'UPDATE menus SET title = ?, link = ?, icon = ?, is_active = ? WHERE id = ?',
    [title, link, icon || null, is_active ? 1 : 0, id]
  );
};

// Hapus menu
exports.deleteMenu = async (id) => {
  await db.execute('DELETE FROM menus WHERE id = ?', [id]);
};
