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

// Ambil menu is_need_login = 1
exports.getPagesNeedLogin = async () => {
  const query = 'SELECT * FROM menus WHERE is_active = 1 AND is_need_login = 1 ORDER BY id ASC';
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
  const rows = await queryAsync(`
    SELECT 
      a.*,
      b.title parent_name
    FROM menus a
    LEFT JOIN menus b on b.id = a.parent
    WHERE a.is_active = 1 
    ORDER BY a.id ASC
  `);
  return { menus_table: rows };
};

// select2MenuParent
exports.select2MenuParent = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.*
    FROM menus a
    WHERE a.is_active = 1  AND a.dropdown = 1
    ORDER BY a.id ASC
  `);
  return { select2MenuParent: rows };
};

// Ambil satu menu untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM menus WHERE id = ?', [id]);
  return rows[0];
};

// Insert menu baru
exports.insertData = async (menu) => {
  const { title, link, icon, urutan, parent, dropdown } = menu;
  const result = await queryAsync(
    'INSERT INTO menus (title, link, icon, urutan, parent, dropdown) VALUES (?, ?, ?, ?, ?, ?)',
    [title, link, icon, urutan, parent, dropdown]
  );
  return result.insertId; // insertId ini akan ada dari mysql
};


// Update menu yang sudah ada
exports.updateData = async (id, menu) => {
  const { title, link, icon, urutan, parent, dropdown } = menu;
  await queryAsync(
    'UPDATE menus SET title = ?, link = ?, icon = ?, urutan = ?, parent = ?, dropdown = ? WHERE id = ?',
    [title, link, icon, urutan, parent, dropdown, id]
  );
};

// Hapus menu permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM menus WHERE id = ?', [id]);
};

// Nonaktifkan menu (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE menus SET is_active = 0 WHERE id = ?', [id]);
};
