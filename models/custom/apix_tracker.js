const db = require('../../utils/db');
const moment = require('moment');
const PDFDocument = require('pdfkit');
const { getUserId, hakakses_user } = require('../../utils/asyncContext');  // ambil id_users
const { sendEmail } = require('../../utils/mailer');
const { sendWhatsapp } = require("../../utils/fonnte");
const QRCode = require('qrcode');
const CodeGenerator = require('../../utils/generateCode');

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
  const hakakses = await hakakses_user() || []; 

  let where = '';
  if (data.is_active) {
    where = ` AND a.is_active IN (${data.is_active})`;
  }
  
  // if (data.id_apix_jadwalmuat > 0) {
    where += ` AND a.id_apix_jadwalmuat = "${data.id_apix_jadwalmuat}"`;
  // }
  
  const sql = `
    SELECT 
      a.*,
      DATE_FORMAT(tgljamtahapan, "%d %b %Y %H:%i:%s") tgljamtahapan
    FROM apix_jadwalmuat_tracker a
    WHERE 1
    ${where}
    ORDER BY a.id ASC
  `;

  const rows = await queryAsync(sql);

  return { apix_tracker_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM apix_jadwalmuat_tracker WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data, userId) => {
  var { start_at} = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    id_hris_pola_shift: data.id_hris_pola_shift,
  };

  const result = await queryAsync(`INSERT INTO apix_jadwalmuat_tracker SET ?`, [insert_data]);
  const insertId = result.insertId;

  // 2. Generate kode otomatis setelah insert
  try {
    const generator = new CodeGenerator('apix_jadwalmuat_tracker'); // cukup nama tabel
    await generator.generate(insertId, { state: 1 }); // state 1 itu untuk generate kode | state 0 tidak generate kode atau bisa hapus saja coding generate codenya
  } catch (err) {
    console.error('Generate kode gagal:', err);
  }

  return { id: result.insertId, table: 'apix_jadwalmuat_tracker' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    id_hris_pola_shift: data.id_hris_pola_shift,    keterangan: data.keterangan,    keterangan: data.keterangan,
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE apix_jadwalmuat_tracker SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  
  return { id, table: 'apix_jadwalmuat_tracker' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM apix_jadwalmuat_tracker WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE apix_jadwalmuat_tracker SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'apix_jadwalmuat_tracker' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE apix_jadwalmuat_tracker SET is_active = 1 WHERE id = ?', [id]);
};

module.exports.printQR_PDF = async (res, filter = {}) => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 30, size: 'A8', layout: 'portrait' });

      // Header response
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename=qr_no_tts.pdf');

      // Error handling
      doc.on('error', err => reject(err));
      res.on('error', err => reject(err));

      // Selesai tulis PDF
      doc.on('end', () => resolve());

      // Pipe ke response
      doc.pipe(res);

      // === Query data ===
      const terima_service = await queryAsync(`
        SELECT 
          b.nopol
        FROM apix_jadwalmuat AS a
        LEFT JOIN apix_m_kendaraan b on b.id = a.id_apix_m_kendaraan
        WHERE a.id = ${filter.id}
        ORDER BY a.id ASC
      `);

      if (!terima_service || terima_service.length === 0) {
        doc.font('Helvetica-Bold').fontSize(14).text('Data tidak ditemukan', 100, 100);
        doc.end();
        return;
      }

      const data = terima_service[0];
      const qrData = data.nopol; 

      // generate QR sebagai buffer
      const qrBuffer = await QRCode.toBuffer(qrData);

      // ukuran QR
      const qrSize = 100;

      // posisi QR di bawah halaman
      const bottomY = doc.page.height - qrSize - 100;
      const centerX = (doc.page.width - qrSize) / 2;

      // gambar QR code
      doc.image(qrBuffer, centerX, bottomY, { width: qrSize, height: qrSize });

      // tulis teks di bawah QR (dua baris)
      doc.font('Helvetica-Bold').fontSize(10);

      // Baris pertama
      doc.text('No Pol:', 0, bottomY + qrSize + 5, {
        align: 'center',
        width: doc.page.width
      });

      // Baris kedua (kode-nya di bawah)
      doc.text(qrData, 0, bottomY + qrSize + 20, {
        align: 'center',
        width: doc.page.width
      });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports.printQRNopol_PDF = async (res, filter = {}) => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 30, size: 'A8', layout: 'portrait' });

      // Header response
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename=qr_no_tts.pdf');

      // Error handling
      doc.on('error', err => reject(err));
      res.on('error', err => reject(err));

      // Selesai tulis PDF
      doc.on('end', () => resolve());

      // Pipe ke response
      doc.pipe(res);

      // === Query data ===
      const terima_service = await queryAsync(`
        SELECT 
          b.nopol
        FROM apix_jadwalmuat AS a
        LEFT JOIN apix_m_kendaraan b on b.id = a.id_apix_m_kendaraan
        WHERE a.nosj = "${filter.nosj}"
        ORDER BY a.id ASC
      `);

      if (!terima_service || terima_service.length === 0) {
        doc.font('Helvetica-Bold').fontSize(14).text('Data tidak ditemukan', 100, 100);
        doc.end();
        return;
      }

      const data = terima_service[0];
      const qrData = data.nopol; 

      // generate QR sebagai buffer
      const qrBuffer = await QRCode.toBuffer(qrData);

      // ukuran QR
      const qrSize = 100;

      // posisi QR di bawah halaman
      const bottomY = doc.page.height - qrSize - 100;
      const centerX = (doc.page.width - qrSize) / 2;

      // gambar QR code
      doc.image(qrBuffer, centerX, bottomY, { width: qrSize, height: qrSize });

      // tulis teks di bawah QR (dua baris)
      doc.font('Helvetica-Bold').fontSize(10);

      // Baris pertama
      doc.text('No Pol:', 0, bottomY + qrSize + 5, {
        align: 'center',
        width: doc.page.width
      });

      // Baris kedua (kode-nya di bawah)
      doc.text(qrData, 0, bottomY + qrSize + 20, {
        align: 'center',
        width: doc.page.width
      });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};
