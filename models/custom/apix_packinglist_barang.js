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

exports.getData = async ({ id_header, is_active }) => {
  if (is_active) {
    where = `WHERE is_active IN (${is_active})`;
  }
  const sql = `
    SELECT * 
    FROM apix_packinglist_barang 
    ${where} AND id_apix_packinglist = ? 
    ORDER BY id ASC
  `;

  const rows = await queryAsync(sql, [id_header]);

  return { apix_packinglist_barang: rows };
};


// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM apix_packinglist_barang WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data, userId) => {
  var { id_apix_packinglist, start_at, keterangan, barang } = data;
  const result = await queryAsync(
    'INSERT INTO apix_packinglist_barang (created_by, id_apix_packinglist, start_at, keterangan, barang) VALUES (?,?,?,?,?)',
    [userId, id_apix_packinglist, start_at, keterangan, barang]
  );
  return { id: result.insertId, table: 'apix_packinglist_barang' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { id_apix_packinglist, start_at, keterangan, barang } = data;
  await queryAsync(
    'UPDATE apix_packinglist_barang SET id_apix_packinglist = ?, start_at = ?, keterangan = ?, barang = ? WHERE id = ?',
    [id_apix_packinglist, start_at, keterangan, barang, id]
  );
  return { id, table: 'apix_packinglist_barang' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM apix_packinglist_barang WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE apix_packinglist_barang SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'apix_packinglist_barang' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE apix_packinglist_barang SET is_active = 1 WHERE id = ?', [id]);
};