const db = require('../../utils/db');

// Ambil semua user
exports.getusers = (callback) => {
  const query = 'SELECT * FROM users WHERE is_active = 1 ORDER BY id ASC';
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

// Helper Promise wrapper
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

// Contoh ambil users plus permissions yg dipilih
exports.getData = async () => {
  const users = await queryAsync(`
    SELECT 
      a.*,
      GROUP_CONCAT(d.nama SEPARATOR ', ') permissions_nama
    FROM users a
    LEFT JOIN users_permissions c ON c.id_users = a.id
    LEFT JOIN permissions d ON d.id = c.id_permissions AND d.is_active = 1
    WHERE a.is_active = 1
    GROUP BY a.id
    ORDER BY a.id ASC
  `);

  // Ambil semua permissions aktif
  const allPermissions = await queryAsync('SELECT * FROM permissions WHERE is_active = 1 ORDER BY id ASC');

  // Ambil semua users_permissions sekali saja
  const usersPermissions = await queryAsync('SELECT id_users, id_permissions FROM users_permissions');

  // Buat map id_users ke array permission id
  const mapuserPermissions = {};
  usersPermissions.forEach(mp => {
    if (!mapuserPermissions[mp.id_users]) mapuserPermissions[mp.id_users] = [];
    mapuserPermissions[mp.id_users].push(mp.id_permissions);
  });

  // Tambahkan property selectedPermissions ke setiap user
  users.forEach(user => {
    user.selectedPermissions = mapuserPermissions[user.id] || [];
  });

  return { users_table: users, permissions_table: allPermissions };
};

// Ambil satu user untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM users WHERE id = ?', [id]);
  return rows[0];
};

// Tambah user baru dan permission-nya
exports.insertData = async (data) => {
  const { username, permissions = [] } = data;

  const result = await queryAsync(
    'INSERT INTO users (username) VALUES (?)',
    [username]
  );

  const userId = result.insertId;

  // Insert relasi permission
  if (permissions.length > 0) {
    const values = Array.isArray(permissions)
      ? permissions.map(id => [userId, id])
      : [[userId, permissions]];

    await queryAsync('INSERT INTO users_permissions (id_users, id_permissions) VALUES ?', [values]);
  }

  return userId;
};

// Update user dan permission-nya
exports.updateData = async (id, data) => {
  const { username, permissions = [] } = data;

  // console.log("Permissions diterima:", permissions); // <= Debug di sini
  await queryAsync(
    'UPDATE users SET username = ? WHERE id = ?',
    [username, id]
  );

  // Hapus permission lama
  await queryAsync('DELETE FROM users_permissions WHERE id_users = ?', [id]);

  // Tambahkan yang baru
  if (permissions.length > 0) {
    const values = Array.isArray(permissions)
      ? permissions.map(pid => [id, pid])
      : [[id, permissions]];

    await queryAsync('INSERT INTO users_permissions (id_users, id_permissions) VALUES ?', [values]);
  }
};

// Hapus user permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM users WHERE id = ?', [id]);
};

// Nonaktifkan user (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE users SET is_active = 0 WHERE id = ?', [id]);
};

// Ambil permission ID yang terkait dengan user tertentu
exports.getPermissionsByuserId = async (id_users) => {
  const rows = await queryAsync(`
    SELECT id_permissions 
    FROM users_permissions 
    WHERE id_users = ?
  `, [id_users]);
  return rows.map(row => row.id_permissions); // hasil: [1, 2, 3]
};
