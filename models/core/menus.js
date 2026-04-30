const db = require('../../utils/db');
const { getUserId } = require('../../utils/asyncContext');  // ambil helper AsyncLocalStorage

exports.getMenus = (callback) => {
  const userId = getUserId() || 0;
  const query = `
    SELECT 
      a.*
    FROM menus a
    WHERE a.is_active = 1  AND is_show_sidebar = 1
      AND a.id IN (
        SELECT DISTINCT
          c.id_menus
        FROM users e
        LEFT JOIN users_permissions a ON a.id_users = e.id
        LEFT JOIN permissions b ON b.id = a.id_permissions
        LEFT JOIN menus_permissions c ON c.id_permissions = b.id
        LEFT JOIN menus d ON d.id = c.id_menus
        WHERE e.id = ?
	    
        UNION all
        
        SELECT 1
      )
    ORDER BY a.urutan ASC
  `;

  db.query(query, [userId], (err, results) => {
    if (err) {
      console.error('QUERY ERROR:', err);
    }
    callback(err, results);
  });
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

exports.menu_navbar = async ({ userId }) => {
  userId = userId || 0;

  const rows = await queryAsync(`
    SELECT 
      a.*
    FROM menus a
    WHERE a.is_active = 1  AND a.link <> "#" AND is_show_sidebar = 1
    AND a.id IN 
    (
      SELECT DISTINCT
        c.id_menus
      FROM users e
      LEFT JOIN users_permissions a ON a.id_users = e.id
      LEFT JOIN permissions b ON b.id = a.id_permissions
      LEFT JOIN menus_permissions c ON c.id_permissions = b.id
      LEFT JOIN menus d ON d.id = c.id_menus
      WHERE e.id = ?

      UNION all

      SELECT 1
    )
    ORDER BY a.title ASC
  `, [userId]);

  return { menu_navbar: rows };
};

// select2_MenuParent
exports.select2_MenuParent = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.*
    FROM menus a
    WHERE a.is_active = 1  AND a.dropdown = 1
    ORDER BY a.id ASC
  `);
  return { select2_MenuParent: rows };
};

// Ambil satu menu untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM menus WHERE id = ?', [id]);
  return rows[0];
};

exports.insertData = async (data, userId) => {
  let { start_at, title, keterangan, link, icon, urutan, parent, dropdown, is_ditagihkan, rupiah, catatan , permissions = [] } = data;

  // select2
  if (parent === null || parent === '' || typeof parent === 'undefined') {
    parent = 0;
  }

  const result = await queryAsync(
    'INSERT INTO menus (start_at, title, keterangan, link, icon, urutan, parent, dropdown, is_ditagihkan, rupiah, catatan ) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    [start_at, title, keterangan, link, icon, urutan, parent, dropdown, is_ditagihkan, rupiah, catatan ]
  );

  const menuId = result.insertId;

  // Insert relasi permission
  if (permissions.length > 0) {
    const values = permissions.map(id => {
      if (parseInt(id) === 7) {
        // Semua hak = 1 untuk permission id = 7
        return [
          menuId,
          id,
          1, // hak_create
          1, // hak_update
          1, // hak_delete
          1, // hak_approve
          1, // hak_disapprove
          1, // hak_reject
          1, // hak_unreject
          1  // hak_print
        ];
      } else {
        // Default hanya hak_create, hak_update, hak_delete = 1, lainnya = 0
        return [
          menuId,
          id,
          1, // hak_create
          1, // hak_update
          1, // hak_delete
          0, // hak_approve
          0, // hak_disapprove
          0, // hak_reject
          0, // hak_unreject
          0  // hak_print
        ];
      }
    });

    // Query insert dengan kolom lengkap
    await queryAsync(
      `INSERT INTO menus_permissions 
       (id_menus, id_permissions, hak_create, hak_update, hak_delete, hak_approve, hak_disapprove, hak_reject, hak_unreject, hak_print) 
       VALUES ?`,
      [values]
    );
  }

  return menuId;
};

// Update menu dan permission-nya
exports.updateData = async (id, data) => {
  let { start_at, title, keterangan, link, icon, urutan, parent, dropdown, is_ditagihkan, rupiah, catatan, permissions = [] } = data;

  try {
    if (parent === null || parent === '' || typeof parent === 'undefined') {
      parent = 0;
    }
    
    // Update data menu
    await queryAsync(
      'UPDATE menus SET start_at = ?, title = ?, keterangan = ?, link = ?, icon = ?, urutan = ?, parent = ?, dropdown = ?, is_ditagihkan = ?, rupiah = ?, catatan = ? WHERE id = ?',
      [start_at, title, keterangan, link, icon, urutan, parent, dropdown, is_ditagihkan, rupiah, catatan, id]
    );

    // Ambil data existing permission untuk menu ini
    const existingRows = await queryAsync(
      'SELECT id_permissions, id_menus FROM menus_permissions WHERE id_menus = ?',
      [id]
    );

    const existingSet = new Set(existingRows.map(r => `${r.id_menus}-${r.id_permissions}`));

    // Convert input baru ke array pasangan [id_menus, id_permissions]
    const newPairs = (Array.isArray(permissions) ? permissions : []).map(pid => [id, pid]);
    const newSet = new Set(newPairs.map(p => `${p[0]}-${p[1]}`));

    // Cari yang harus dihapus (ada di DB tapi tidak ada di input baru)
    const toDelete = existingRows
      .filter(r => !newSet.has(`${r.id_menus}-${r.id_permissions}`))
      .map(r => r.id_permissions);

    // Cari yang harus di-insert (ada di input baru tapi tidak ada di DB)
    const toInsert = newPairs.filter(p => !existingSet.has(`${p[0]}-${p[1]}`));

    // Hanya jalankan delete kalau ada
    if (toDelete.length > 0) {
      await queryAsync(
        'DELETE FROM menus_permissions WHERE id_menus = ? AND id_permissions IN (?)',
        [id, toDelete]
      );
    }

    // Hanya jalankan insert kalau ada
    if (toInsert.length > 0) {
      await queryAsync(
        'INSERT INTO menus_permissions (id_menus, id_permissions) VALUES ?',
        [toInsert]
      );
    }

  } catch (error) {
    console.error('Error updating menu & permissions:', error);
    throw error;
  }
};

//SELECT2 MULTI UNTUK YG NORMAL

// exports.updateData = async (id, data) => {
//   const { title, keterangan, link, icon, urutan, parent, dropdown, permissions = [] } = data;

//   await queryAsync(
//     'UPDATE menus SET title = ?,  keterangan= ?, link = ?, icon = ?, urutan = ?, parent = ?, dropdown = ? WHERE id = ?',
//     [title, keterangan, link, icon, urutan, parent, dropdown, id]
//   );

//   await queryAsync('DELETE FROM menus_permissions WHERE id_menus = ?', [id]);

//   if (permissions.length > 0) {
//     const values = Array.isArray(permissions)
//       ? permissions.map(pid => [id, pid])
//       : [[id, permissions]];

//     await queryAsync('INSERT INTO menus_permissions (id_menus, id_permissions) VALUES ?', [values]);
//   }
// };

// Hapus menu permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM menus WHERE id = ?', [id]);
};

// Nonaktifkan menu (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE menus SET is_active = 0 WHERE id = ?', [id]);
};

exports.menu_sidebar = async ({ userId }) => {
  userId = userId || 0;

  const rows = await queryAsync(`
    SELECT 
      a.*
    FROM menus a
    WHERE a.is_active = 1  AND is_show_sidebar = 1
      AND a.id IN (
        SELECT DISTINCT
          c.id_menus
        FROM users e
        LEFT JOIN users_permissions a ON a.id_users = e.id
        LEFT JOIN permissions b ON b.id = a.id_permissions
        LEFT JOIN menus_permissions c ON c.id_permissions = b.id
        LEFT JOIN menus d ON d.id = c.id_menus
        WHERE e.id = ?
	    
        UNION all
        
        SELECT 1
      )
    ORDER BY a.urutan ASC
  `, [userId]);

  return { menu_sidebar: rows };
};