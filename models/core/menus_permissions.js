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

exports.getData = async ({ id_header }) => {

  const sql = `
    SELECT
      a.id,
      b.title,
      a.hak_create,
      a.hak_update,
      a.hak_delete,
      a.hak_approve,
      a.hak_disapprove,
      a.hak_reject,
      a.hak_print
    FROM menus_permissions a
    INNER JOIN menus b ON b.id = a.id_menus
    WHERE a.id_permissions = ?
    ORDER BY b.id
  `;

  const rows = await queryAsync(sql, [id_header]);

  return { menus_permissions: rows };
};


// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM blank_d WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data) => {
  const { id_blank_h, kode, keterangan, nama } = data;
  const result = await queryAsync(
    'INSERT INTO blank_d (id_blank_h, kode, keterangan, nama) VALUES (?,?,?,?)',
    [id_blank_h, kode, keterangan, nama]
  );
  return result.insertId; // insertId ini akan ada dari mysql
};

// Update hak akses permission
exports.updatePermission = async ({ id, data }) => {
  const { add, edit, del, print, approve, disapprove, reject } = data;

  try {
      await queryAsync(
          `UPDATE menus_permissions SET 
              hak_create = ?, 
              hak_update = ?, 
              hak_delete = ?, 
              hak_print = ?, 
              hak_approve = ?, 
              hak_disapprove = ?, 
              hak_reject = ?
          WHERE id = ?`,
          [add, edit, del, print, approve, disapprove, reject, id]
      );

      // selalu return object, mirip getData
      return { success: true };
  } catch (error) {
      console.error('Error update permission:', error);
      return { success: false, error: error.message };
  }
};


// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM blank_d WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE blank_d SET is_active = 0 WHERE id = ?', [id]);
};
