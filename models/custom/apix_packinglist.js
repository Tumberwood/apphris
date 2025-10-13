const db = require('../../utils/db');
const moment = require('moment');
const PDFDocument = require('pdfkit');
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
    where = ` AND a.is_active IN (${data.is_active})`;
  }

  const rows = await queryAsync(
    `SELECT 
      a.* ,
      b.nama customer,
      DATE_FORMAT(tglpacking, "%d %b %Y") tglpacking
    FROM apix_packinglist a
    LEFT JOIN apix_m_customer b on b.id = a.id_apix_m_customer
    WHERE 1 ${where}` +
    (start_date && end_date ? ` AND tglpacking BETWEEN ? AND ?` : '') +
    ` ORDER BY a.id ASC`,
    start_date && end_date ? [start_date, end_date] : []
  );

  return { apix_packinglist_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM apix_packinglist WHERE id = ?', [id]);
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
    id_apix_m_customer: data.id_apix_m_customer,
    tglpacking: moment(data.tglpacking, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  const result = await queryAsync(`INSERT INTO apix_packinglist SET ?`, [insert_data]);
  const insertId = result.insertId;

  return { id: result.insertId, table: 'apix_packinglist' };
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
    id_apix_m_customer: data.id_apix_m_customer,
    tglpacking: moment(data.tglpacking, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE apix_packinglist SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  
  return { id, table: 'apix_packinglist' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM apix_packinglist WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE apix_packinglist SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'apix_packinglist' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE apix_packinglist SET is_active = 1 WHERE id = ?', [id]);
};

// Update hak akses permission
exports.kode_koli = async ({ id, apix_packinglistId_apix_m_customer, apix_packinglistTanggal}) => {
 
  try {
      var row = await queryAsync(
          `SELECT
            COUNT(a.id) + 1 c_id,
            b.kode kode_customer,
            DATE_FORMAT(STR_TO_DATE('${apix_packinglistTanggal}', '%d%m%y'), '%Y-%m-%d') AS tgl,
            CONCAT(b.kode, '/${apix_packinglistTanggal}/', LPAD(COUNT(a.id) + 1, 3, '0')) AS kode
          FROM apix_packinglist a
          CROSS JOIN apix_m_customer b ON b.id = ${apix_packinglistId_apix_m_customer}
          WHERE a.is_active = 1 AND a.id <> ? AND a.tglpacking = DATE_FORMAT(STR_TO_DATE('${apix_packinglistTanggal}', '%d%m%y'), '%Y-%m-%d')`,
          [id]
      );

      // selalu return object, mirip getData
      return { success: true, kode: row[0].kode };
  } catch (error) {
      console.error('Error update permission:', error);
      return { success: false, error: error.message, kode: '' };
  }
};

// select2_apix_packinglist
exports.select2_apix_packinglist = async ({id_apix_jadwalmuat_koli_old}) => {
  const rows = await queryAsync(`
    SELECT 
      a.id,
      b.id id_apix_jadwalmuat_koli,
      CONCAT(a.kode) nama
  FROM apix_packinglist a
  LEFT JOIN apix_jadwalmuat_koli b ON b.id_apix_packinglist = a.id 
  WHERE a.is_active = 1 AND (b.id IS NULL OR b.id = ${id_apix_jadwalmuat_koli_old})
  ORDER BY a.nama ASC
  `);
  return { select2_apix_packinglist: rows };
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
          a.kode
        FROM apix_packinglist AS a
        WHERE a.id = ${filter.id}
        ORDER BY a.id ASC
      `);

      if (!terima_service || terima_service.length === 0) {
        doc.font('Helvetica-Bold').fontSize(14).text('Data tidak ditemukan', 100, 100);
        doc.end();
        return;
      }

      const data = terima_service[0];
      const qrData = data.kode; 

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
      doc.text('Kode Koli:', 0, bottomY + qrSize + 5, {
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