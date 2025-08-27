const db = require('../../utils/db');
const { getUserId } = require('../../utils/asyncContext');  // ambil id_users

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
exports.getData = async (data = {}) => {
  let where = '';
  if (data.is_active) {
    where = `WHERE is_active IN (${data.is_active})`;
  }

  const rows = await queryAsync(`
    SELECT 
    * 
    FROM notif_footer 
    ${where} 
    ORDER BY id ASC
  `);
  return { notif_footer_table: rows };
};

// Ambil semua data aktif
exports.getAktifFooter = async () => {
  const rows = await queryAsync('SELECT * FROM notif_footer WHERE is_active = 1 ORDER BY id ASC');
  return { getAktifFooter: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM notif_footer WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data) => {
  const { start_at, keterangan, color } = data;
  const userId = getUserId() || 0;
  const result = await queryAsync(
    'INSERT INTO notif_footer (created_by, start_at, keterangan, color) VALUES (?,?,?,?)',
    [userId, start_at, keterangan, color]
  );
  return result.insertId; // insertId ini akan ada dari mysql
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  const { start_at, keterangan, color } = data;
  await queryAsync(
    'UPDATE notif_footer SET start_at = ?, keterangan = ?, color = ? WHERE id = ?',
    [start_at, keterangan, color, id]
  );
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM notif_footer WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE notif_footer SET is_active = 0 WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE notif_footer SET is_active = 1 WHERE id = ?', [id]);
};
