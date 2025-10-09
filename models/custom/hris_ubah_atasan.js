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

  const rows = await queryAsync(`
  SELECT 
    a.*,
    DATE_FORMAT(a.tanggal, "%d %b %Y") tanggal,
    lama.nama atasan_lama,
    baru.nama atasan_baru
  FROM hris_ubah_atasan a
  LEFT JOIN pegawai_m lama ON lama.id = a.id_pegawai_m_lama
  LEFT JOIN pegawai_m baru ON baru.id = a.id_pegawai_m_baru
  ${where}
  ORDER BY a.id ASC
  `);
  return { hris_ubah_atasan_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM hris_ubah_atasan WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru dan generate kode otomatis
exports.insertData = async (data, userId) => {
  var { start_at} = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    id_pegawai_m_lama: data.id_pegawai_m_lama,
    id_pegawai_m_baru: data.id_pegawai_m_baru,
    tanggal: moment(data.tanggal, 'DD MMM YYYY').format('YYYY-MM-DD'),
    keterangan: data.keterangan,
  };

  const result = await queryAsync(`INSERT INTO hris_ubah_atasan SET ?`, [insert_data]);
  const insertId = result.insertId;
  
  return { id: result.insertId, table: 'hris_ubah_atasan' };
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    id_pegawai_m_lama: data.id_pegawai_m_lama,
    id_pegawai_m_baru: data.id_pegawai_m_baru,
    tanggal: moment(data.tanggal, 'DD MMM YYYY').format('YYYY-MM-DD'),
    keterangan: data.keterangan,
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE hris_ubah_atasan SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  return { id, table: 'hris_ubah_atasan' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM hris_ubah_atasan WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE hris_ubah_atasan SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'hris_ubah_atasan' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE hris_ubah_atasan SET is_active = 1 WHERE id = ?', [id]);
};

//SELECT2

// select2_hris_ubah_atasan
exports.select2_hris_ubah_atasan = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.id,
      CONCAT(a.nama) nama
    FROM hris_ubah_atasan a
    WHERE a.is_active = 1
    ORDER BY a.nama ASC
  `);
  return { select2_hris_ubah_atasan: rows };
};

exports.updateAtasan = async ({ id}) => {
  var row = await queryAsync(`
    SELECT
      id_pegawai_m_lama,
      id_pegawai_m_baru
    FROM hris_ubah_atasan a
    WHERE a.id = ${id} AND a.is_active = 1 
  `);

  try {
      await queryAsync(
          `UPDATE pegawai_m
          SET id_pegawai_m_atasan_l = ${row[0].id_pegawai_m_baru}
          WHERE id_pegawai_m_atasan_l = ${row[0].id_pegawai_m_lama}
          `
      );

      // selalu return object, mirip getData
      return { success: true };
  } catch (error) {
      console.error('Error update permission:', error);
      return { success: false, error: error.message };
  }
};