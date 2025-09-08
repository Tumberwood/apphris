const db = require('../../utils/db');
const moment = require('moment');
const PDFDocument = require('pdfkit');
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
  const hakakses = await hakakses_user() || [];  // <-- pakai nama lain
  // console.log(hakakses);

  const start_date = data.start_date ? moment(data.start_date, 'DD MMM YYYY').format('YYYY-MM-DD') : null;
  const end_date   = data.end_date   ? moment(data.end_date, 'DD MMM YYYY').format('YYYY-MM-DD') : null;

  let where = '';
  if (data.is_active) {
    where = ` AND is_active IN (${data.is_active})`;
  }

  const rows = await queryAsync(
    `SELECT 
      * 
    FROM blank_h 
    WHERE 1 ${where}` +
    (start_date && end_date ? ` AND tanggal BETWEEN ? AND ?` : '') +
    ` ORDER BY id ASC`,
    start_date && end_date ? [start_date, end_date] : []
  );

  return { blank_h_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM blank_h WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data, userId) => {
  var { start_at, kode, nama, tanggal, keterangan } = data;
  const tanggal_ymd = moment(tanggal, 'DD MMM YYYY').format('YYYY-MM-DD');

  const result = await queryAsync(
    'INSERT INTO blank_h (created_by, start_at, kode, nama, tanggal, keterangan) VALUES (?,?,?,?,?,?)',
    [userId, start_at, kode, nama, tanggal_ymd, keterangan]
  );

  return { id: result.insertId, table: 'blank_h' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at, kode, nama, tanggal, keterangan } = data;
  const tanggal_ymd = moment(tanggal, 'DD MMM YYYY').format('YYYY-MM-DD');

  await queryAsync(
    'UPDATE blank_h SET start_at = ?, kode = ?, nama = ?, tanggal = ?, keterangan = ? WHERE id = ?',
    [start_at, kode, nama, tanggal_ymd, keterangan, id]
  );
  return { id, table: 'blank_h' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM blank_h WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE blank_h SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'blank_h' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE blank_h SET is_active = 1 WHERE id = ?', [id]);
};

exports.generatePDF = async (res, filter = {}) => {
  let where = 'WHERE 1';
  const params = [];

  if (filter.id) {
    where += ' AND id = ?';
    params.push(filter.id);
  }
  if (filter.start_date && filter.end_date) {
    where += ' AND tanggal BETWEEN ? AND ?';
    params.push(
      moment(filter.start_date, 'DD MMM YYYY').format('YYYY-MM-DD'),
      moment(filter.end_date, 'DD MMM YYYY').format('YYYY-MM-DD')
    );
  }

  const data = await queryAsync(
    `SELECT id, kode, nama, tanggal, keterangan FROM blank_h ${where} ORDER BY id ASC`,
    params
  );

  const doc = new PDFDocument({ 
    margin: 30, 
    size: 'A4',
    layout: 'portrait' // default 'portrait', bisa juga 'portrait'
  });  

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline; filename=data_blank_h.pdf');

  doc.pipe(res);

  // Judul
  doc.fontSize(12).text(`Print ${data[0].nama}`, { align: 'center' });
  doc.moveDown(1);

  // Tabel
  const tableTop = 80;
  let y = tableTop;
  const rowHeight = 25;

  const columns = [
    { header: 'ID', width: 50 },
    { header: 'Kode', width: 100 },
    { header: 'Nama', width: 150 },
    { header: 'Tanggal', width: 100 },
    { header: 'Keterangan', width: 150 },
  ];

  const tableLeft = doc.page.margins.left;

  // Fungsi gambar border sel
  function drawRow(yPos, row) {
    let x = tableLeft;

    columns.forEach((col, i) => {
      doc.rect(x, yPos, col.width, rowHeight).stroke();
      let text = row[i] ?? '';
      doc.text(text, x + 5, yPos + 7, { width: col.width - 10, ellipsis: true });
      x += col.width;
    });
  }

  // Header
  drawRow(y, columns.map(c => c.header));
  y += rowHeight;

  // Isi data
  data.forEach(d => {
    const row = [
      d.id?.toString() ?? '',
      d.kode ?? '',
      d.nama ?? '',
      d.tanggal ? moment(d.tanggal).format('DD MMM YYYY') : '',
      d.keterangan ?? ''
    ];

    // Tambah halaman jika melebihi batas
    if (y + rowHeight > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
      y = tableTop;
      drawRow(y, columns.map(c => c.header)); // header baru di halaman baru
      y += rowHeight;
    }

    drawRow(y, row);
    y += rowHeight;
  });

  doc.end();
};
