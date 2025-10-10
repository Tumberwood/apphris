const db = require('../../utils/db');
const bcrypt = require('bcryptjs');  // tambah require bcryptjs

// Helper Promise wrapper
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

// Ambil data user lengkap dengan permissions yang dipilih
exports.getData = async () => {
  const users = await queryAsync(`
    SELECT 
      a.*,
      GROUP_CONCAT(d.nama SEPARATOR ', ') permissions_nama
    FROM users a
    LEFT JOIN users_permissions c ON c.id_users = a.id
    LEFT JOIN permissions d ON d.id = c.id_permissions AND d.is_active = 1
    WHERE a.is_active = 1 AND a.is_solusi = 0
    GROUP BY a.id
    ORDER BY a.id ASC
  `);

  const allPermissions = await queryAsync('SELECT * FROM permissions WHERE is_active = 1 ORDER BY id ASC');
  const usersPermissions = await queryAsync('SELECT id_users, id_permissions FROM users_permissions');

  const mapuserPermissions = {};
  usersPermissions.forEach(mp => {
    if (!mapuserPermissions[mp.id_users]) mapuserPermissions[mp.id_users] = [];
    mapuserPermissions[mp.id_users].push(mp.id_permissions);
  });

  users.forEach(user => {
    user.selectedPermissions = mapuserPermissions[user.id] || [];
  });

  return { users_table: users, permissions_table: allPermissions };
};

// Ambil data user berdasarkan id
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM users WHERE id = ?', [id]);
  return rows[0];
};

// Insert user baru: simpan username + hashed password + permissions
exports.insertData = async (data) => {
  const { start_at, is_solusi, username, name, email, password, permissions = [] } = data;

  // Hash password sebelum simpan
  const hashedPassword = await bcrypt.hash(password, 8);

  const result = await queryAsync(
    'INSERT INTO users (start_at, is_solusi, username, name, email, password) VALUES (?,?,?, ?,?, ?)',
    [start_at, is_solusi, username, name, email, hashedPassword]
  );

  const userId = result.insertId;

  // Insert relasi permission jika ada
  if (permissions.length > 0) {
    const values = Array.isArray(permissions)
      ? permissions.map(id => [userId, id])
      : [[userId, permissions]];

    await queryAsync('INSERT INTO users_permissions (id_users, id_permissions) VALUES ?', [values]);
  }
  
  // Insert ke tabel user_customize
  await queryAsync('INSERT INTO user_customize (id_users) VALUES (?)', [userId]);

  return userId;
};

// Update user: hanya username dan permissions (password tidak diubah)
exports.updateData = async (id, data) => {
  const { is_solusi, start_at, name, permissions = [] } = data;

  await queryAsync(
    'UPDATE users SET is_solusi = ?, start_at = ?, name = ? WHERE id = ?',
    [is_solusi, start_at, name, id]
  );

  // Hapus permission lama
  await queryAsync('DELETE FROM users_permissions WHERE id_users = ?', [id]);

  // Insert permission baru jika ada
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

// Ambil permission id terkait user tertentu
exports.getPermissionsByuserId = async (id_users) => {
  const rows = await queryAsync(`
    SELECT id_permissions 
    FROM users_permissions 
    WHERE id_users = ?
  `, [id_users]);
  return rows.map(row => row.id_permissions);
};

// Cek apakah nilai field (username/email) sudah unik, excludeId opsional untuk edit
exports.isUnique = async (field, value, excludeId = null) => {
  if (!['username', 'email'].includes(field)) {
    throw new Error('Field tidak valid untuk pengecekan uniqueness');
  }

  let sql = `SELECT COUNT(*) as count FROM users WHERE ${field} = ?`;
  const params = [value];

  if (excludeId) {
    sql += ' AND id != ?';
    params.push(excludeId);
  }

  const rows = await queryAsync(sql, params);
  return rows[0].count === 0;
};

// Update hak akses permission
exports.unblockUser = async ({ id}) => {
 
  try {
      await queryAsync(
          `UPDATE users SET 
            is_blokir = 0, 
            failed_login = 0
          WHERE id = ?`,
          [id]
      );

      // selalu return object, mirip getData
      return { success: true };
  } catch (error) {
      console.error('Error update permission:', error);
      return { success: false, error: error.message };
  }
};

exports.sendApi = async ({ username, password }) => {
  try {
    // Validasi input
    if (!username || !password) {
      return { success: false, message: 'Username dan Password wajib diisi' };
    }

    // Cari user berdasarkan username
    const users = await queryAsync(
      `SELECT id, username, password, name
       FROM users
       WHERE username = ? AND is_active = 1
       LIMIT 1`,
      [username]
    );

    if (users.length === 0) {
      return { success: false, message: 'Username tidak ditemukan' };
    }

    const user = users[0];

    // Cek password terenkripsi pakai bcrypt
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return { success: false, message: 'Password salah' };
    }

    // Kalau login sukses
    return {
      success: true,
      message: 'Login berhasil',
      data: {
        id: user.id,
        name: user.name,
        username: user.username
      }
    };

  } catch (err) {
    console.error('sendApi login error:', err);
    return { success: false, error: err.message };
  }
};