const db = require('../../utils/db');

// Ambil semua data
exports.getnotif_footer = (callback) => {
  const query = 'SELECT * FROM notif_footer WHERE is_active = 1 ORDER BY id ASC';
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
  const query = 'SELECT * FROM notif_footer WHERE is_active = 1 ORDER BY id ASC';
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

// Ambil semua data aktif
exports.getData = async () => {
  const rows = await queryAsync('SELECT * FROM notif_footer WHERE is_active = 1 ORDER BY id ASC');
  return { notif_footer_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM notif_footer WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data) => {
  const { keterangan, color } = data;
  const result = await queryAsync(
    'INSERT INTO notif_footer (keterangan, color) VALUES (?,?)',
    [keterangan, color]
  );
  return result.insertId; // insertId ini akan ada dari mysql
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  const { keterangan, color } = data;
  await queryAsync(
    'UPDATE notif_footer SET keterangan = ?, color = ? WHERE id = ?',
    [keterangan, color, id]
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
