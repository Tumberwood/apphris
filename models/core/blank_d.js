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
    FROM blank_d 
    ${where} AND id_blank_h = ? 
    ORDER BY id ASC
  `;

  const rows = await queryAsync(sql, [id_header]);

  return { blank_d: rows };
};


// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM blank_d WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data, userId) => {
  var { start_at} = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    
    id_blank_h: data.id_blank_h,
    kode: data.kode,
    nama: data.nama,
    keterangan: data.keterangan,
  };

  const result = await queryAsync(`INSERT INTO blank_d SET ?`, [insert_data]);
  const insertId = result.insertId;
  return { id: result.insertId, table: 'blank_d' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    
    kode: data.kode,
    nama: data.nama,
    keterangan: data.keterangan,
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE blank_d SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  return { id, table: 'blank_d' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM blank_d WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE blank_d SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'blank_d' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE blank_d SET is_active = 1 WHERE id = ?', [id]);
};