const db = require('../../utils/db');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const { getUserId } = require('../../utils/asyncContext'); 

function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}


// Ambil semua data aktif

exports.getData = async (params = {}) => {
  // pakai userId dari params jika ada, kalau tidak fallback ke AsyncLocalStorage
  const userId = params.userId|| 0;

  const rows = await queryAsync(`
      SELECT DISTINCT
       e.*
      FROM users e
      WHERE e.id = ?
  `, [userId]);

  return { user_profile: rows };
};


// Insert user baru: simpan username + hashed password + permissions
exports.insertData = async (data) => {
  const { username, name, email, password} = data;

  // Hash password sebelum simpan
  const hashedPassword = await bcrypt.hash(password, 8);

  const result = await queryAsync(
    'INSERT INTO users (username, name, email, password) VALUES (?, ?,?, ?)',
    [username, name, email, hashedPassword]
  );

  const userId = result.insertId;

  return userId;
};

// Update profil user versi aman
exports.updateData = async (id, data) => {
  const userId = id || getUserId(); 
  if (!userId) throw new Error('User ID tidak ditemukan');

  const { name, password, web_path } = data;

  let sql = 'UPDATE users SET name = ?';
  const params = [name];

  // Update password jika diisi
  if (password && password.trim() !== '') {
    const hashed = await bcrypt.hash(password, 8);
    sql += ', password = ?';
    params.push(hashed);
  }

  // Update foto profile jika ada file dan buffer tersedia
  if (web_path && web_path.buffer) {
    const uploadDir = path.join(__dirname, '../../public/files/profile');

    // Buat folder kalau belum ada
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    const ext = path.extname(web_path.originalname) || '.png';
    const filename = `user_${userId}${ext}`;
    const filepath = path.join(uploadDir, filename);

    try {
      fs.writeFileSync(filepath, web_path.buffer);
      sql += ', web_path = ?';
      params.push(`/public/files/profile/${filename}`);
    } catch (err) {
      console.error('Gagal menulis file profile:', err);
      throw new Error('Gagal menyimpan file profile');
    }
  }

  sql += ' WHERE id = ?';
  params.push(userId);

  await queryAsync(sql, params);

  return true;
};
