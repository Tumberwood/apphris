const db = require('../../utils/db');

// Ambil semua menu
exports.getMenus = (callback) => {
  const query = 'SELECT * FROM menus WHERE is_active = 1 ORDER BY id ASC';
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

// Contoh ambil menus plus permissions yg dipilih
exports.getData = async () => {
  const menus = await queryAsync(`
    SELECT 
      a.*,
      b.title parent_name,
      GROUP_CONCAT(d.nama SEPARATOR ', ') permissions_nama
    FROM menus a
    LEFT JOIN menus b on b.id = a.parent
    LEFT JOIN menus_permissions c ON c.id_menus = a.id
    LEFT JOIN permissions d ON d.id = c.id_permissions AND d.is_active = 1
    WHERE a.is_active = 1
    GROUP BY a.id
    ORDER BY a.id ASC
  `);

  // Ambil semua permissions aktif
  const allPermissions = await queryAsync('SELECT * FROM permissions WHERE is_active = 1 ORDER BY id ASC');

  // Ambil semua menus_permissions sekali saja
  const menusPermissions = await queryAsync('SELECT id_menus, id_permissions FROM menus_permissions');

  // Buat map id_menus ke array permission id
  const mapMenuPermissions = {};
  menusPermissions.forEach(mp => {
    if (!mapMenuPermissions[mp.id_menus]) mapMenuPermissions[mp.id_menus] = [];
    mapMenuPermissions[mp.id_menus].push(mp.id_permissions);
  });

  // Tambahkan property selectedPermissions ke setiap menu
  menus.forEach(menu => {
    menu.selectedPermissions = mapMenuPermissions[menu.id] || [];
  });

  return { menus_table: menus, permissions_table: allPermissions };
};


// menu_navbar
exports.menu_navbar = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.*
    FROM menus a
    WHERE a.is_active = 1  AND a.link <> "#"
    ORDER BY a.id ASC
  `);
  return { menu_navbar: rows };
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

// Tambah menu baru dan permission-nya
exports.insertData = async (data) => {
  const { title, link, icon, urutan, parent, dropdown, permissions = [] } = data;

  const result = await queryAsync(
    'INSERT INTO menus (title, link, icon, urutan, parent, dropdown) VALUES (?, ?, ?, ?, ?, ?)',
    [title, link, icon, urutan, parent, dropdown]
  );

  const menuId = result.insertId;

  // Insert relasi permission
  if (permissions.length > 0) {
    const values = Array.isArray(permissions)
      ? permissions.map(id => [menuId, id])
      : [[menuId, permissions]];

    await queryAsync('INSERT INTO menus_permissions (id_menus, id_permissions) VALUES ?', [values]);
  }

  return menuId;
};

// Update menu dan permission-nya
exports.updateData = async (id, data) => {
  const { title, link, icon, urutan, parent, dropdown, permissions = [] } = data;

  // console.log("Permissions diterima:", permissions); // <= Debug di sini
  await queryAsync(
    'UPDATE menus SET title = ?, link = ?, icon = ?, urutan = ?, parent = ?, dropdown = ? WHERE id = ?',
    [title, link, icon, urutan, parent, dropdown, id]
  );

  // Hapus permission lama
  await queryAsync('DELETE FROM menus_permissions WHERE id_menus = ?', [id]);

  // Tambahkan yang baru
  if (permissions.length > 0) {
    const values = Array.isArray(permissions)
      ? permissions.map(pid => [id, pid])
      : [[id, permissions]];

    await queryAsync('INSERT INTO menus_permissions (id_menus, id_permissions) VALUES ?', [values]);
  }
};

// Hapus menu permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM menus WHERE id = ?', [id]);
};

// Nonaktifkan menu (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE menus SET is_active = 0 WHERE id = ?', [id]);
};

// Ambil permission ID yang terkait dengan menu tertentu
exports.getPermissionsByMenuId = async (id_menus) => {
  const rows = await queryAsync(`
    SELECT id_permissions 
    FROM menus_permissions 
    WHERE id_menus = ?
  `, [id_menus]);
  return rows.map(row => row.id_permissions); // hasil: [1, 2, 3]
};
