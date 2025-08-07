const db = require('../../utils/db');

// Ambil semua data
exports.getpermissions = (callback) => {
  const query = 'SELECT * FROM permissions WHERE is_active = 1 ORDER BY id ASC';
  // console.log('MENJALANKAN QUERY:', query);
  db.query(query, (err, results) => {
    if (err) {
      console.error('QUERY ERROR:', err);
    } else {
      // console.log('HASIL QUERY:', results);
    }
    callback(err, results);
  });
};

// Ambil data is_need_login = 1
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
exports.getData = async () => {
  const menus = await queryAsync(`
    SELECT 
      a.*,
      b.title parent_name
    FROM menus a
    LEFT JOIN menus b on b.id = a.parent
    WHERE a.is_active = 1 
    ORDER BY a.id ASC
  `);

  // Tambahkan selected permission kalau ada id param (untuk edit)
  if (menus.length === 1) {
    const menuId = menus[0].id;
    const permissions = await queryAsync('SELECT id_permissions FROM menus_permissions WHERE id_menus = ?', [menuId]);
    const selectedIds = permissions.map(p => p.id_permissions);

    const allPermissions = await queryAsync('SELECT * FROM permissions WHERE is_active = 1 ORDER BY id ASC');
    allPermissions.forEach(p => {
      p.selected = selectedIds.includes(p.id);
    });

    return { menus_table: menus, permissions_table: allPermissions };
  }

  // default tanpa selected
  const allPermissions = await queryAsync('SELECT * FROM permissions WHERE is_active = 1 ORDER BY id ASC');
  return { menus_table: menus, permissions_table: allPermissions };
};


// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM permissions WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data) => {
  const { nama } = data;
  const result = await queryAsync(
    'INSERT INTO permissions (nama) VALUES (?)',
    [nama]
  );
  return result.insertId; // insertId ini akan ada dari mysql
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  const { nama } = data;
  await queryAsync(
    'UPDATE permissions SET nama = ? WHERE id = ?',
    [nama, id]
  );
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM permissions WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE permissions SET is_active = 0 WHERE id = ?', [id]);
};
