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
    a.*,
    comp.nama company,
    cab.nama cabang,
    divisi.nama divisi,
    dep.nama departemen,
    jab.nama jabatan,
    lev.nama level,
    al.nama atasan_l,
    atl.nama atasan_tl
  FROM pegawai_m a
  LEFT JOIN company_m comp on comp.id = a.id_company_m
  LEFT JOIN cabang_m cab on cab.id = a.id_cabang_m
  LEFT JOIN divisi_m divisi on divisi.id = a.id_divisi_m
  LEFT JOIN departemen_m dep on dep.id = a.id_departemen_m
  LEFT JOIN jabatan_m jab on jab.id = a.id_jabatan_m
  LEFT JOIN level_m lev on lev.id = a.id_level_m
  LEFT JOIN pegawai_m al on al.id = a.id_pegawai_m_atasan_l
  LEFT JOIN pegawai_m atl on atl.id = a.id_pegawai_m_atasan_tl
  ${where}
  ORDER BY a.id ASC
  `);
  return { pegawai_m_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM pegawai_m WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru dan generate kode otomatis
exports.insertData = async (data, userId) => {
  var { start_at, id_company_m, id_cabang_m, id_jabatan_m, id_departemen_m, id_divisi_m, id_level_m, id_pegawai_m_atasan_l, id_pegawai_m_atasan_tl, no_ktp, kode, nama, keterangan } = data;
  var userId = getUserId() || 0;
  console.log(userId);

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    id_company_m: id_company_m,
    id_cabang_m: id_cabang_m,
    id_jabatan_m: id_jabatan_m,
    id_departemen_m: id_departemen_m,
    id_divisi_m: id_divisi_m,
    id_level_m: id_level_m,
    id_pegawai_m_atasan_l: id_pegawai_m_atasan_l,
    id_pegawai_m_atasan_tl: id_pegawai_m_atasan_tl,
    no_ktp: no_ktp,
    kode: kode || '',
    nama: nama,
    keterangan: keterangan
  };

  const result = await queryAsync(`INSERT INTO pegawai_m SET ?`, [insert_data]);
  const insertId = result.insertId;
  
  // 2. Generate kode otomatis setelah insert
  try {
    const generator = new CodeGenerator('pegawai_m'); // cukup nama tabel
    await generator.generate(insertId, { state: 1 }); // state 1 itu untuk generate kode | state 0 tidak generate kode atau bisa hapus saja coding generate codenya
  } catch (err) {
    console.error('Generate kode gagal:', err);
  }

  return { id: result.insertId, table: 'pegawai_m' };
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at, id_company_m, id_cabang_m, id_jabatan_m, id_departemen_m, id_divisi_m, id_level_m, id_pegawai_m_atasan_l, id_pegawai_m_atasan_tl, no_ktp, kode, nama, keterangan } = data;
  var userId = getUserId() || 0;
  console.log(userId);

  // 1. update data dulu
  const update_data = {
    created_by: userId,
    start_at: start_at,
    id_company_m: id_company_m,
    id_cabang_m: id_cabang_m,
    id_jabatan_m: id_jabatan_m,
    id_departemen_m: id_departemen_m,
    id_divisi_m: id_divisi_m,
    id_level_m: id_level_m,
    id_pegawai_m_atasan_l: id_pegawai_m_atasan_l,
    id_pegawai_m_atasan_tl: id_pegawai_m_atasan_tl,
    no_ktp: no_ktp,
    kode: kode || '',
    nama: nama,
    keterangan: keterangan
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE pegawai_m SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  return { id, table: 'pegawai_m' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM pegawai_m WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE pegawai_m SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'pegawai_m' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE pegawai_m SET is_active = 1 WHERE id = ?', [id]);
};


//SELECT2

// select2_pegawai_m
exports.select2_pegawai_m = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.id,
      a.nama,
      a.kode
    FROM pegawai_m a
    WHERE a.is_active = 1
    ORDER BY a.id ASC
  `);
  return { select2_pegawai_m: rows };
};