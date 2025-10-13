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

// Ambil semua data aktif
exports.getData = async (data = {}) => {
  let where = '';
  if (data.is_active) {
    where = `WHERE a.is_active IN (${data.is_active})`;
  }

  const rows = await queryAsync(`
  SELECT 
    a.*
  FROM apix_m_customer a
  ${where}
  ORDER BY a.id ASC
  `);
  return { apix_m_customer_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM apix_m_customer WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru dan generate kode otomatis
exports.insertData = async (data, userId) => {
  var { start_at} = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    kode: data.kode,
    nama: data.nama,
    keterangan: data.keterangan,
  };

  const result = await queryAsync(`INSERT INTO apix_m_customer SET ?`, [insert_data]);
  const insertId = result.insertId;
  
  // 2. Generate kode otomatis setelah insert
  try {
    const generator = new CodeGenerator('apix_m_customer'); // cukup nama tabel
    await generator.generate(insertId, { state: 1 }); // state 1 itu untuk generate kode | state 0 tidak generate kode atau bisa hapus saja coding generate codenya
  } catch (err) {
    console.error('Generate kode gagal:', err);
  }

  return { id: result.insertId, table: 'apix_m_customer' };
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
  const sql = `UPDATE apix_m_customer SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  return { id, table: 'apix_m_customer' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM apix_m_customer WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE apix_m_customer SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'apix_m_customer' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE apix_m_customer SET is_active = 1 WHERE id = ?', [id]);
};

//SELECT2

// select2_apix_m_customer
exports.select2_apix_m_customer = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.id,
      CONCAT(a.kode, " - ", a.nama) nama
    FROM apix_m_customer a
    WHERE a.is_active = 1
    ORDER BY a.nama ASC
  `);
  return { select2_apix_m_customer: rows };
};