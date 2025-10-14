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
    where = `WHERE a.is_active IN (${is_active})`;
  }
  const sql = `
    SELECT 
      a.*,
      DATE_FORMAT(tglkirim, "%d %b %Y %H:%i:%s") tglkirim,
      DATE_FORMAT(tglmuat, "%d %b %Y %H:%i:%s") tglmuat,
      b.kode packing
    FROM apix_jadwalmuat_koli a
    LEFT JOIN apix_packinglist b on b.id = a.id_apix_packinglist
    ${where} AND a.id_apix_jadwalmuat = ? 
    ORDER BY a.id ASC
  `;

  const rows = await queryAsync(sql, [id_header]);

  return { apix_jadwalmuat_koli: rows };
};


// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM apix_jadwalmuat_koli WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data, userId) => {
  var { id_apix_jadwalmuat, start_at, catatan, id_apix_packinglist } = data;
  const result = await queryAsync(
    'INSERT INTO apix_jadwalmuat_koli (created_by, id_apix_jadwalmuat, start_at, catatan, id_apix_packinglist) VALUES (?,?,?,?,?)',
    [userId, id_apix_jadwalmuat, start_at, catatan, id_apix_packinglist]
  );
  return { id: result.insertId, table: 'apix_jadwalmuat_koli' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { id_apix_jadwalmuat, start_at, catatan, id_apix_packinglist } = data;
  await queryAsync(
    'UPDATE apix_jadwalmuat_koli SET id_apix_jadwalmuat = ?, start_at = ?, catatan = ?, id_apix_packinglist = ? WHERE id = ?',
    [id_apix_jadwalmuat, start_at, catatan, id_apix_packinglist, id]
  );
  return { id, table: 'apix_jadwalmuat_koli' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM apix_jadwalmuat_koli WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE apix_jadwalmuat_koli SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'apix_jadwalmuat_koli' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE apix_jadwalmuat_koli SET is_active = 1 WHERE id = ?', [id]);
};