const db = require('../../utils/db');
const moment = require('moment');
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

// Ambil semua data aktif
exports.getData = async (data = {}) => {
  let where = '';
  if (data.is_active) {
    where = `WHERE a.is_active IN (${data.is_active})`;
  }

  // jika pakai tanggal maka tambahkan :
  // const rows = await queryAsync(`
  //   SELECT 
  //     a.*,
  //     DATE_FORMAT(a.tanggal, "%d %b %Y") tanggal
  //   FROM blank_m as a
  //   ${where}
  //   ORDER BY a.id ASC
  // `);

  const rows = await queryAsync(`
    SELECT 
      a.* 
    FROM blank_m as a
    ${where}
    ORDER BY a.id ASC
  `);
  return { blank_m_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM blank_m WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru dan generate kode otomatis
exports.insertData = async (data, userId) => {
  var { start_at, kode, nama, keterangan } = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,

    kode: data.kode,
    nama: data.nama,
    keterangan: data.keterangan,
    // tanggal: moment(data.tanggal, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  const result = await queryAsync(`INSERT INTO blank_m SET ?`, [insert_data]);
  const insertId = result.insertId;
  
  // 2. Generate kode otomatis setelah insert
  try {
    const generator = new CodeGenerator('blank_m'); // cukup nama tabel
    await generator.generate(insertId, { state: 1 }); // state 1 itu untuk generate kode | state 0 tidak generate kode atau bisa hapus saja coding generate codenya
  } catch (err) {
    console.error('Generate kode gagal:', err);
  }

  return { id: result.insertId, table: 'blank_m' };
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at, kode, nama, keterangan } = data;
  
  // 1. update data dulu
  const update_data = {
    start_at: start_at,

    kode: data.kode,
    nama: data.nama,
    keterangan: data.keterangan,
    // tanggal: moment(data.tanggal, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE blank_m SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);

  return { id, table: 'blank_m' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM blank_m WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE blank_m SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'blank_m' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE blank_m SET is_active = 1 WHERE id = ?', [id]);
};