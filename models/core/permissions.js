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
  // Ambil semua permissions aktif
  const permissions = await queryAsync(`
    SELECT * FROM permissions WHERE is_active = 1 ORDER BY id ASC
  `);

  // Ambil semua menus aktif
  const menus = await queryAsync(`SELECT * FROM menus WHERE is_active = 1 ORDER BY id ASC
  `);

  // Ambil relasi menus_permissions
  const menusPermissions = await queryAsync('SELECT id_menus, id_permissions FROM menus_permissions');

  // Buat map id_permissions ke array id_menus
  const mapPermissionMenus = {};
  menusPermissions.forEach(mp => {
    if (!mapPermissionMenus[mp.id_permissions]) mapPermissionMenus[mp.id_permissions] = [];
    mapPermissionMenus[mp.id_permissions].push(mp.id_menus);
  });

  // Tambahkan property selectedMenus ke tiap permission
  permissions.forEach(permission => {
    permission.selectedMenus = mapPermissionMenus[permission.id] || [];
  });

  return {
    permissions_table: permissions,
    menus_table: menus,
  };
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
