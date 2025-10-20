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
    FROM hris_m_cuti as a
    ${where}
    ORDER BY a.id ASC
  `);
  return { hris_m_cuti_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM hris_m_cuti WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru dan generate kode otomatis
exports.insertData = async (data, userId) => {
  var { start_at, kode, nama, hari, keterangan } = data;

  // 1. Insert data dulu
  const result = await queryAsync(
    'INSERT INTO hris_m_cuti (created_by, start_at, kode, nama, hari, keterangan) VALUES (?,?,?,?,?,?)',
    [userId, start_at, kode || '', nama, hari, keterangan]
  );
  const insertId = result.insertId;
  
  // 2. Generate kode otomatis setelah insert
  try {
    const generator = new CodeGenerator('hris_m_cuti'); // cukup nama tabel
    await generator.generate(insertId, { state: 1 }); // state 1 itu untuk generate kode | state 0 tidak generate kode atau bisa hapus saja coding generate codenya
  } catch (err) {
    console.error('Generate kode gagal:', err);
  }

  return { id: result.insertId, table: 'hris_m_cuti' };
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at, kode, nama, hari, keterangan } = data;
  await queryAsync(
    'UPDATE hris_m_cuti SET start_at = ?, kode = ?, nama = ?, hari = ?, keterangan = ? WHERE id = ?',
    [start_at, kode, nama, hari, keterangan, id]
  );
  return { id, table: 'hris_m_cuti' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM hris_m_cuti WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE hris_m_cuti SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'hris_m_cuti' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE hris_m_cuti SET is_active = 1 WHERE id = ?', [id]);
};

// select2_hris_m_cuti
exports.select2_hris_m_cuti = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.id,
      CONCAT(a.nama, IF(a.hari > 0, CONCAT(' (', a.hari, ' Hari)'), '')) AS nama
    FROM hris_m_cuti a
    WHERE a.is_active = 1
    ORDER BY a.nama ASC;
  `);
  return { select2_hris_m_cuti: rows };
};