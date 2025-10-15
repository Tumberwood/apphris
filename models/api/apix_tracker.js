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


exports.sendApi = async (data) => {
  try {
    // Validasi input minimal
    if (!data.id_apix_jadwalmuat) {
      return { success: false, message: 'id_apix_jadwalmuat wajib diisi' };
    }

    // Build WHERE clause
    let where = `WHERE a.is_active IN (1)`;
    where += ` AND a.id_apix_jadwalmuat = "${data.id_apix_jadwalmuat}"`;

    // Query ambil semua data tracker
    const sql = `
      SELECT 
        a.*,
        DATE_FORMAT(a.tgljamtahapan, "%d %b %Y %H:%i:%s") AS tgljamtahapan
      FROM apix_jadwalmuat_tracker a
      ${where}
      ORDER BY a.id ASC
    `;

    const result = await queryAsync(sql);

    // Return hasil agar bisa dikonsumsi DataTables
    return {
      success: true,
      message: 'Data berhasil diambil',
      data: result || []
    };

  } catch (err) {
    console.error('sendApi error:', err);
    return { success: false, error: err.message };
  }
};