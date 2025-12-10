const db = require('../../utils/db');
const moment = require('moment');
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

exports.getData = async ({ id_header, is_active, userId }) => {
  let rows = [];

  if (id_header > 0) {
    // Bangun kondisi WHERE
    let where = '';
    if (is_active) {
      where = `WHERE a.is_active IN (${is_active})`;
    }

    const sql = `
      SELECT 
        a.*,
        DATE_FORMAT(tanggal_lahir, "%d %b %Y") tanggal_lahir
      FROM pegawai_m_keluarga as a
      ${where} ${where ? 'AND' : 'WHERE'} id_pegawai_m = ? 
    `;

    rows = await queryAsync(sql, [id_header]);
  } else {
    const sql = `
      SELECT 
        a.*,
        DATE_FORMAT(tanggal_lahir, "%d %b %Y") tanggal_lahir
      FROM pegawai_m_keluarga as a
      where a.created_by = '${userId}' AND id_pegawai_m = 0 AND a.is_active = 1
    `;

    rows = await queryAsync(sql, [id_header]);
  }

  return { pegawai_m_keluarga: rows };
};


// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM pegawai_m_keluarga WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data, userId) => {
   var { start_at} = data;
  
    // 1. Insert data dulu
    const insert_data = {
      created_by: data.userId,
      start_at: data.start_at,
      id_pegawai_m: data.id_header,
      keterangan: data.keterangan,
    };
  
    const result = await queryAsync(`INSERT INTO pegawai_m_keluarga SET ?`, [insert_data]);
    const insertId = result.insertId;
  return { id: result.insertId, table: 'pegawai_m_keluarga' };
};


// Update data yang sudah ada

exports.updateData = async ({ id, field, value }) => {

  console.log("UPDATE:", { id, field, value });

  // Jika kolom adalah tanggal, convert dulu
  if (field === "tanggal_lahir") {
    value = moment(value, ['%d %b %Y', 'YYYY-MM-DD']).DATE_FORMAT('YYYY-MM-DD');
  }

  // Validasi agar field tidak kosong atau tidak dikenal
  const allowedFields = [
    'hubungan', 'nama', 'tanggal_lahir', 'gender', 'pendidikan', 'pekerjaan', 
    'start_at', 'keterangan'
  ];

  if (!allowedFields.includes(field)) {
    throw new Error(`Field '${field}' tidak valid untuk update.`);
  }

  // SQL update 1 kolom dinamis
  const sql = `
    UPDATE pegawai_m_keluarga 
    SET ${field} = ? 
    WHERE id = ?
  `;

  await queryAsync(sql, [value, id]);

  // Return format tetap sesuai request sebelumnya
  return { 
    id, 
    table: 'pegawai_m_keluarga',
    updated_field: field,
    new_value: value
  };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM pegawai_m_keluarga WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE pegawai_m_keluarga SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'pegawai_m_keluarga' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE pegawai_m_keluarga SET is_active = 1 WHERE id = ?', [id]);
};

exports.hapusDraft = async (data) => {
  try {

    // ambil data terbaru berdasarkan created_on untuk validasi
    const lastRow = await queryAsync(`
      SELECT TOP 1 *
      FROM pegawai_m_keluarga
      WHERE created_by = ?
      AND (id_pegawai_m = 0)
      ORDER BY created_on DESC
    `, [data.userId]);

    if (!lastRow) {
      return { success: false, msg: "Data tidak ditemukan atau tidak memenuhi syarat." };
    }

    // update menjadi nonaktif
    const sql = `
      UPDATE pegawai_m_keluarga
      SET is_active = 0
      WHERE created_by = ?
      AND is_active = 1
      AND (id_pegawai_m = 0)
    `;

    await queryAsync(sql, [data.userId]);

    return { success: true, msg: "Data berhasil dinonaktifkan." };

  } catch (err) {
    console.error(err);
    return { success: false, msg: "Error saat menonaktifkan data.", err };
  }
};