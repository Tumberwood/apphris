const db = require('../../utils/db');
const moment = require('moment');
const pdf = require("html-pdf-node");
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

// Generate PDF dengan filter query bebas (pakai html-pdf-node)
exports.generatePDF = async (res, filter = {}) => {
  let where = 'WHERE 1';
  const params = [];

  // Filter id / start_date / end_date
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

  // Query data
  const data = await queryAsync(
    `SELECT id, kode, nama, tanggal, keterangan FROM blank_h ${where} ORDER BY id ASC`,
    params
  );

  // Buat HTML PDF
  const html = `
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; font-size: 12px; }
          h2 { text-align: center; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #000; padding: 5px; text-align: left; }
          th { background-color: #f2f2f2; }
        </style>
      </head>
      <body>
        <h2>Data Blank H</h2>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Kode</th>
              <th>Nama</th>
              <th>Tanggal</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>
            ${data.map(d => `
              <tr>
                <td>${d.id ?? ''}</td>
                <td>${d.kode ?? ''}</td>
                <td>${d.nama ?? ''}</td>
                <td>${d.tanggal ? moment(d.tanggal).format('DD MMM YYYY') : ''}</td>
                <td>${d.keterangan ?? ''}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
    </html>
  `;

  const file = { content: html };
  const options = { format: 'A4', margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' } };

  try {
    const pdfBuffer = await pdf.generatePdf(file, options);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename=data_blank_h.pdf');
    res.send(pdfBuffer);
  } catch (err) {
    console.error(err);
    res.status(500).send('Terjadi kesalahan generate PDF');
  }
};