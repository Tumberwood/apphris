const axios = require('axios');
const qs = require('qs'); // npm install qs
const db = require('../../utils/db');
const ActivityLogger = require('../../utils/activityLogger'); // sesuaikan path

// Helper Promise wrapper
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

// Apps Script URL
const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbzBMJbX-yodqSmtP84hGsvJ-QskKQRSqPT0B8kSk763dpFG899kIp-1njFqt_gwQYh_aQ/exec';

exports.sendApi = async ({ username, nosj, tahapan, extension }) => {
  try {
    // 🔹 Validasi input
    if (!nosj) return { success: false, message: 'No SJ wajib diisi' };
    if (!tahapan) return { success: false, message: 'Tahapan wajib diisi' };

    // 🔹 Cek SJ di DB
    const cek_sj = await queryAsync(
      `
      SELECT a.id AS id_apix_jadwalmuat
      FROM apix_jadwalmuat a
      WHERE a.nosj = ?
    `,
      [nosj]
    );

    if (!cek_sj || cek_sj.length === 0) {
      return { success: false, message: `No SJ (${nosj}) tidak ditemukan!` };
    }

    const id_apix_jadwalmuat = cek_sj[0].id_apix_jadwalmuat;
    const filename = `${tahapan}_${nosj}${extension}`;

    // 🔹 Panggil Apps Script untuk cari file di Google Drive
    const response = await axios.post(
      APPS_SCRIPT_URL,
      { filename }, // langsung JSON
      { headers: { 'Content-Type': 'application/json' } }
    );

    const resData = response.data;

    if (!resData.success) {
      return { success: false, message: `File (${filename}) tidak ditemukan di Google Drive` };
    }

    // 🔹 Ambil file terbaru berdasarkan waktu modified DESC
    const latestFile = resData.files.sort(
      (a, b) => new Date(b.modified) - new Date(a.modified)
    )[0];

    const link = latestFile.url;

    if (tahapan == 'Muat') {
      field = 'url_foto_muat';
    } else {
      field = 'url_foto_kirim';
    }

    // 🔹 Update DB
    await queryAsync(
      `
      UPDATE apix_jadwalmuat
      SET ${field} = ?
      WHERE id = ?
    `,
      [link, id_apix_jadwalmuat]
    );
    
    var track = await queryAsync(`
      SELECT 
        id as id_users
      FROM users 
      WHERE username = ? AND is_active = 1
      `, [username]
    );
    var id_users = track[0].id_users;
    
    // Buat ActivityLogger dengan username
    const logger = new ActivityLogger('apix_jadwalmuat', { id_users, userName: username });
    await logger.log('UPLOAD', id_apix_jadwalmuat, 'Upload Foto: ');


    // 🔹 Return hasil sukses
    return {
      success: true,
      message: 'Upload sukses dan database terupdate',
      link,
      detail: latestFile,
    };
  } catch (err) {
    console.error(
      'sendApi error:',
      err.response ? err.response.data : err.message
    );
    return { success: false, message: err.message };
  }
};
