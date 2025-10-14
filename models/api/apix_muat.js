const db = require('../../utils/db');
const { getUserId } = require('../../utils/asyncContext');  // ambil id_users
const CodeGenerator = require('../../utils/generateCode');   // pastikan path benar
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


exports.sendApi = async ({
  username,
  nosj,
  nopol,
  tahapan,
  status,
  timestamp,
  keterangan,
  diterimaoleh
}) => {
  
    // Insert ke tracker
    const insert_data = {
      // id_apix_jadwalmuat,
      dilakukanoleh: username,
      nosjcaption: nosj,
      tahapan,
      status,
      start_at: timestamp,
      tgljamtahapan: timestamp,
      // created_by: id_users,
      keterangan,
      diterimaoleh
    };

    const result = await queryAsync(`INSERT INTO apix_jadwalmuat_tracker SET ?`, [insert_data]);

    return ['Sukses']; // <--- Mirip PHP: echo json_encode(array("Sukses"));

};

// exports.sendApi = async ({
//   username,
//   nosj,
//   nopol,
//   tahapan,
//   status,
//   timestamp,
//   keterangan,
//   diterimaoleh
// }) => {
//   try {
//     // Cek SJ
//     var cek_sj = await queryAsync(`
//       SELECT 
//         a.id AS id_apix_jadwalmuat,
//         b.nopol
//       FROM apix_jadwalmuat a
//       LEFT JOIN apix_m_kendaraan b ON b.id = a.id_apix_m_kendaraan
//       WHERE a.nosj = ? AND a.is_active = 1
//     `, [nosj]);

//     if (!cek_sj || cek_sj.length === 0) {
//       return ['No SJ tidak ditemukan!'];
//     }

//     var id_apix_jadwalmuat = cek_sj[0].id_apix_jadwalmuat;
//     var nopol_header = cek_sj[0].nopol;

//     // Cek apakah tahapan sudah ada
//     var track = await queryAsync(`
//       SELECT COUNT(id) AS c_id
//       FROM apix_jadwalmuat_tracker 
//       WHERE id_apix_jadwalmuat = ? AND is_active = 1 AND tahapan = ?
//     `, [id_apix_jadwalmuat, tahapan]);

//     if (track[0].c_id > 0) {
//       return ['Gagal Muat, No SJ sudah pernah dimuat!'];
//     }

//     // Cek Nopol harus sama
//     if (nopol !== nopol_header) {
//       return ['Nopol Tidak sesuai!'];
//     }

//     // Ambil user ID
//     var userData = await queryAsync(`
//       SELECT id AS id_users
//       FROM users 
//       WHERE username = ? AND is_active = 1
//     `, [username]);

//     if (!userData || userData.length === 0) {
//       return ['User tidak ditemukan!'];
//     }

//     var id_users = userData[0].id_users;

//     // Insert ke tracker
//     const insert_data = {
//       id_apix_jadwalmuat,
//       dilakukanoleh: username,
//       nosjcaption: nosj,
//       tahapan,
//       status,
//       start_at: timestamp,
//       tgljamtahapan: timestamp,
//       created_by: id_users,
//       keterangan,
//       diterimaoleh
//     };

//     const result = await queryAsync(`INSERT INTO apix_jadwalmuat_tracker SET ?`, [insert_data]);

//     // Activity Logger
//     const logger = new ActivityLogger('apix_jadwalmuat_tracker', { id_users, userName: username });
//     await logger.log('CREATE', result.insertId, 'SCAN MUAT APPS: ');

//     return ['Sukses']; // <--- Mirip PHP: echo json_encode(array("Sukses"));

//   } catch (err) {
//     console.error('sendApi error:', err);
//     return [`Error: ${err.message}`];
//   }
// };