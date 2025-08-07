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
    SELECT 
      a.* ,
    GROUP_CONCAT(d.title SEPARATOR ', ') menus_nama
    FROM permissions a
    LEFT JOIN menus_permissions c ON c.id_permissions = a.id
    LEFT JOIN menus d on d.id = c.id_menus AND d.is_active = 1
    WHERE a.is_active = 1 
    GROUP BY a.id
    ORDER BY a.id ASC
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
// Insert new data
exports.insertData = async (data) => {
  const { nama, menus = [] } = data;

  try {
    const result = await queryAsync(
      'INSERT INTO permissions (nama) VALUES (?)',
      [nama]
    );

    const permissionsId = result.insertId;

    // Insert permission relationships
    if (menus.length > 0) {
      const values = Array.isArray(menus)
        ? menus.map(id => [id, permissionsId])
        : [[menus, permissionsId]];

      await queryAsync('INSERT INTO menus_permissions (id_menus, id_permissions) VALUES ?', [values]);
    }

    return permissionsId;
  } catch (error) {
    // Handle or rethrow the error
    console.error('Error inserting data:', error);
    throw error;
  }
};

// Update existing data
exports.updateData = async (id, data) => {
  const { nama, menus = [] } = data;

  try {
    await queryAsync(
      'UPDATE permissions SET nama = ? WHERE id = ?',
      [nama, id]
    );

    // Delete existing permission relationships first to prevent duplicates
    await queryAsync('DELETE FROM menus_permissions WHERE id_permissions = ?', [id]);

    // Insert new permission relationships
    if (menus.length > 0) {
      const values = Array.isArray(menus)
        ? menus.map(menuId => [menuId, id])
        : [[menus, id]];

      await queryAsync('INSERT INTO menus_permissions (id_menus, id_permissions) VALUES ?', [values]);
    }
  } catch (error) {
    // Handle or rethrow the error
    console.error('Error updating data:', error);
    throw error;
  }
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM permissions WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE permissions SET is_active = 0 WHERE id = ?', [id]);
};
