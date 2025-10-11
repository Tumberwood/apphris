const db = require('../../utils/db');
const { getUserId } = require('../../utils/asyncContext');  // ambil id_users
const CodeGenerator = require('../../utils/generateCode');   // pastikan path benar

// Helper Promise wrapper
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

exports.sendApi = async ({ kode, nama, keterangan }) => {
  try {
    // Validasi minimal
    if (!kode || !nama) {
      return { success: false, message: 'Kode dan Nama wajib diisi' };
    }

    await queryAsync(
      `INSERT INTO blank_m (kode, nama, keterangan)
       VALUES (?, ?, ?)`,
      [kode, nama, keterangan || null]
    );

    return { success: true, message: 'Data berhasil disimpan' };
  } catch (err) {
    console.error('sendApi error:', err);
    return { success: false, error: err.message };
  }
};