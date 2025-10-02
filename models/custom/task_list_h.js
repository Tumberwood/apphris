const db = require('../../utils/db');
const moment = require('moment');
const { getUserId, hakakses_user } = require('../../utils/asyncContext');  // ambil id_users

// Helper Promise wrapper
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

exports.getData = async (data = {}) => {
  const hakakses = await hakakses_user() || [];  // <-- pakai menu lain
  // console.log(hakakses);

  const start_date = data.start_date ? moment(data.start_date, 'DD MMM YYYY').format('YYYY-MM-DD') : null;
  const end_date   = data.end_date   ? moment(data.end_date, 'DD MMM YYYY').format('YYYY-MM-DD') : null;

  let where = '';
  if (data.is_active) {
    where = ` AND a.is_active IN (${data.is_active})`;
  }

  const rows = await queryAsync(
    `SELECT 
      a.*,
      DATE_FORMAT(a.tanggal, "%d %b %Y") tanggal,
      name dibuat_oleh 
    FROM task_list_h a
    LEFT JOIN users b on b.id = a.created_by
    WHERE 1 ${where}` +
    (start_date && end_date ? ` AND a.tanggal BETWEEN ? AND ?` : '') +
    ` ORDER BY a.id ASC`,
    start_date && end_date ? [start_date, end_date] : []
  );

  return { task_list_h_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM task_list_h WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data, userId) => {
  var { start_at, kepada, menu, tanggal, keterangan } = data;
  const tanggal_ymd = moment(tanggal, 'DD MMM YYYY').format('YYYY-MM-DD');

  const result = await queryAsync(
    'INSERT INTO task_list_h (created_by, start_at, kepada, menu, tanggal, keterangan) VALUES (?,?,?,?,?,?)',
    [userId, start_at, kepada, menu, tanggal_ymd, keterangan]
  );

  return { id: result.insertId, table: 'task_list_h' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at, kepada, menu, tanggal, keterangan } = data;
  const tanggal_ymd = moment(tanggal, 'DD MMM YYYY').format('YYYY-MM-DD');

  await queryAsync(
    'UPDATE task_list_h SET start_at = ?, kepada = ?, menu = ?, tanggal = ?, keterangan = ? WHERE id = ?',
    [start_at, kepada, menu, tanggal_ymd, keterangan, id]
  );
  return { id, table: 'task_list_h' };
};


// Insert data baru
exports.insertData = async (data, userId) => {
  var { start_at} = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    kepada: data.kepada,
    menu: data.menu,
    keterangan: data.keterangan,
    tanggal: moment(data.tanggal, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  const result = await queryAsync(`INSERT INTO task_list_h SET ?`, [insert_data]);
  const insertId = result.insertId;
  return { id: result.insertId, table: 'task_list_h' };
};

// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    kepada: data.kepada,
    menu: data.menu,
    keterangan: data.keterangan,
    tanggal: moment(data.tanggal, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE task_list_h SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  
  return { id, table: 'task_list_h' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM task_list_h WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE task_list_h SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'task_list_h' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE task_list_h SET is_active = 1 WHERE id = ?', [id]);
};