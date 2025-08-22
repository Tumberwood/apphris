const db = require('../../utils/db');
const { getUserId } = require('../../utils/asyncContext');  // ambil id_users
const CodeGenerator = require('../../utils/generateCode');   // pastikan path benar

//Untuk Upload foto
const path = require('path');
const fs = require('fs');

// Helper Promise wrapper
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

// Ambil semua data aktif
exports.getData = async () => {
  const rows = await queryAsync('SELECT * FROM settings WHERE is_active = 1 ORDER BY id ASC');
  return { settings_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM settings WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru dan generate max_failed_login otomatis
exports.insertData = async (data) => {
  const { start_at, max_failed_login, nama, blokir_login } = data;

  // 1. Insert data dulu
  const result = await queryAsync(
    'INSERT INTO settings (start_at, max_failed_login, nama, blokir_login) VALUES (?,?,?,?)',
    [start_at, max_failed_login || '', nama, blokir_login]
  );
  const insertId = result.insertId;
  
  // 2. Generate max_failed_login otomatis setelah insert
  try {
    const generator = new CodeGenerator('settings'); // cukup nama tabel
    await generator.generate(insertId, { state: 1 });
  } catch (err) {
    console.error('Generate max_failed_login gagal:', err);
  }

  // Kembalikan ID insert saja
  return insertId;
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  const { web_path, start_at, max_failed_login, nama, blokir_login } = data;

  // Ambil data lama untuk cek logo sebelumnya
  const [setting] = await queryAsync('SELECT web_path FROM settings WHERE id = ?', [id]);
  const oldLogoPath = setting && setting.web_path ? path.join(__dirname, '../../', setting.web_path) : null;

  let newWebPath = setting ? setting.web_path : null;

  // Update logo jika ada file baru
  if (web_path) {
      const uploadDir = path.join(__dirname, '../../public/files/logo');
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

      const ext = path.extname(web_path.originalname); // ambil ekstensi file
      const filename = `logo_${id}${ext}`;
      const filepath = path.join(uploadDir, filename);

      // Hapus logo lama jika ada
      if (oldLogoPath && fs.existsSync(oldLogoPath)) {
          fs.unlinkSync(oldLogoPath);
      }

      // Simpan file baru
      fs.writeFileSync(filepath, web_path.buffer);

      // Update web_path untuk database
      newWebPath = `/public/files/logo/${filename}`;
  }

  // Update data di database
  await queryAsync(
      'UPDATE settings SET web_path = ?, start_at = ?, max_failed_login = ?, nama = ?, blokir_login = ? WHERE id = ?',
      [newWebPath, start_at, max_failed_login, nama, blokir_login, id]
  );

  return true;
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM settings WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE settings SET is_active = 0 WHERE id = ?', [id]);
};
