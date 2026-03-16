const db = require('../../utils/db');
const moment = require('moment');
const PDFDocument = require('pdfkit');
const pdf = require('html-pdf-node');
const { getUserId, hakakses_user } = require('../../utils/asyncContext');  // ambil id_users
const { sendEmail } = require('../../utils/mailer');
const { sendWhatsapp } = require("../../utils/fonnte");
const QRCode = require('qrcode');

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
  var { start_at} = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    kode: data.kode,
    nama: data.nama,
    keterangan: data.keterangan,
    email: data.email,
    no_whatsapp: data.no_whatsapp,
    tanggal: moment(data.tanggal, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  const result = await queryAsync(`INSERT INTO blank_h SET ?`, [insert_data]);
  const insertId = result.insertId;

  //kirim email
  // const newId = result.insertId;
  // var email = "ferryibnu86@gmail.com";

  // // Ambil data terakhir yang baru dimasukkan
  // const [newData] = await queryAsync('SELECT kode, nama, tanggal, keterangan FROM blank_h WHERE id = ?', [newId]);

  // if (newData && email) {
  //   // Buat tabel HTML
  //   const htmlContent = `
  //     <p>Halo ${nama}, data baru sudah dibuat:</p>
  //     <table border="1" cellpadding="5" cellspacing="0">
  //       <thead>
  //         <tr>
  //           <th>Kode</th>
  //           <th>Nama</th>
  //           <th>Tanggal</th>
  //           <th>Keterangan</th>
  //         </tr>
  //       </thead>
  //       <tbody>
  //         <tr>
  //           <td>${newData.kode}</td>
  //           <td>${newData.nama}</td>
  //           <td>${moment(newData.tanggal).format('DD MMM YYYY')}</td>
  //           <td>${newData.keterangan}</td>
  //         </tr>
  //       </tbody>
  //     </table>
  //   `;

  //   // Kirim email
  //   await sendEmail(email, 'Data Baru Dibuat', htmlContent, true);
  // }
  return { id: result.insertId, table: 'blank_h' };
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
    email: data.email,
    no_whatsapp: data.no_whatsapp,
    tanggal: moment(data.tanggal, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE blank_h SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  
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

// fungsi generatePDF

//PRINT
exports.generatePDF = async (res, filter = {}) => {
  try {
    // Ambil data dari DB
    const rows = await queryAsync(
      `SELECT 
        a.kode,
        DATE_FORMAT(a.tanggal, "%d %b %Y") tanggal,
        a.nama,
        a.keterangan
      FROM blank_h a
      WHERE id = ?
       `, [filter.id]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).send('Data tidak ditemukan');
    }

    const data = rows[0];

    // --- HTML template ---
    const html = `
<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>Surat Permohonan Order Bangun</title>

<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">

</head>
<body>

<div class="container mt-4">
<h3 class="text-center">Print ${data.nama}</h3>

<table class="table table-striped table-hover table-bordered display" style="width:100%">
<thead>
<tr>
<th>Kode</th>
<th>Tanggal</th>
<th>Nama</th>
<th>Keterangan</th>
</tr>
</thead>

<tbody>
<tr>
<td>${data.kode}</td>
<td>${data.tanggal}</td>
<td>${data.nama}</td>
<td>${data.keterangan}</td>
</tr>
</tbody>

</table>

</div>

</body>
</html>
`;

    // --- generate PDF ---
    const file = { content: html };
    const options = { format: 'A4', printBackground: true };
    const buffer = await pdf.generatePdf(file, options);

    res.setHeader('Content-Type', 'application/pdf');
    res.send(buffer);

  } catch (err) {
    console.error('PDF Error:', err);
    res.status(500).send('Gagal generate PDF: ' + err.message);
  }
};

exports.sendDataEmail = async (data = {}) => {
  const { id, rows, email, subject = 'Data Baru Dibuat' } = data;

  if (!email) {
    return { success: false, message: 'Email tujuan belum diset' };
  }

  let tableRows = [];

  if (rows && Array.isArray(rows) && rows.length > 0) {
    tableRows = rows;
  } else if (id) {
    const [row] = await queryAsync(
      'SELECT kode, nama, tanggal, keterangan FROM blank_h WHERE id = ?',
      [id]
    );
    if (row) tableRows = [row];
  }

  if (!tableRows.length) {
    return { success: false, message: 'Data tidak ditemukan' };
  }

  // Buat tabel HTML
  let htmlTableRows = '';
  tableRows.forEach(d => {
    htmlTableRows += `
      <tr>
        <td>${d.kode}</td>
        <td>${d.nama}</td>
        <td>${moment(d.tanggal).format('DD MMM YYYY')}</td>
        <td>${d.keterangan}</td>
      </tr>
    `;
  });

  const htmlContent = `
    <p>Halo, berikut data terbaru:</p>
    <table border="1" cellpadding="5" cellspacing="0">
      <thead>
        <tr>
          <th>Kode</th>
          <th>Nama</th>
          <th>Tanggal</th>
          <th>Keterangan</th>
        </tr>
      </thead>
      <tbody>
        ${htmlTableRows}
      </tbody>
    </table>
  `;

  try {
    const info = await sendEmail(email, subject, htmlContent, true);
    return { success: true, info };
  } catch (err) {
    return { success: false, message: err.message || err };
  }
};

/**
 * 
 * SEND WHATSAPP
 * 
 */
exports.sendWhatsappFonnte = async (data = {}) => {
  const { id, target, message } = data;

  if (!id) {
    return { success: false, message: "ID data belum diset" };
  }
  if (!target) {
    return { success: false, message: "Nomor WA tujuan belum diset" };
  }

  // Ambil data dari blank_h berdasarkan id
  const [row] = await queryAsync(
    "SELECT kode, nama, tanggal, keterangan FROM blank_h WHERE id = ?",
    [id]
  );

  if (!row) {
    return { success: false, message: "Data tidak ditemukan" };
  }

  // Buat pesan default kalau message tidak dikirim
  const waMessage = message || 
    `Halo, data baru dibuat:\nKode: ${row.kode}\nNama: ${row.nama}\nTanggal: ${moment(row.tanggal).format("DD MMM YYYY")}\nKeterangan: ${row.keterangan}`;

  try {
    const result = await sendWhatsapp({
      target,
      message: waMessage
    });

    return { success: true, result };
  } catch (err) {
    return { success: false, message: err.message || err };
  }
};