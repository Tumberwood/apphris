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
      b.nama driver,
      c.nopol,
      DATE_FORMAT(tglsj, "%d %b %Y") tglsj,
      c_id
    FROM apix_jadwalmuat a
    LEFT JOIN apix_m_driver b on b.id = a.id_apix_m_driver
    LEFT JOIN apix_m_kendaraan c on c.id = a.id_apix_m_kendaraan
    LEFT JOIN (
      SELECT
        COUNT(id) c_id,
        detail.id_apix_jadwalmuat
      FROM apix_jadwalmuat_koli detail
      GROUP BY id_apix_jadwalmuat
    ) d on d.id_apix_jadwalmuat = a.id
    WHERE 1 ${where}` +
    (start_date && end_date ? ` AND tglsj BETWEEN ? AND ?` : '') +
    ` ORDER BY a.id ASC`,
    start_date && end_date ? [start_date, end_date] : []
  );

  return { apix_jadwalmuat_table: rows };
};

// Ambil satu data untuk edit
exports.getDataById = async (id) => {
  const rows = await queryAsync('SELECT * FROM apix_jadwalmuat WHERE id = ?', [id]);
  return rows[0];
};

// Insert data baru
exports.insertData = async (data, userId) => {
  var { start_at} = data;

  // 1. Insert data dulu
  const insert_data = {
    created_by: userId,
    start_at: start_at,
    nosj: data.nosj,
    keterangan: data.keterangan,
    id_apix_m_driver: data.id_apix_m_driver,
    id_apix_m_kendaraan: data.id_apix_m_kendaraan,
    tglsj: moment(data.tglsj, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  const result = await queryAsync(`INSERT INTO apix_jadwalmuat SET ?`, [insert_data]);
  const insertId = result.insertId;

  return { id: result.insertId, table: 'apix_jadwalmuat' };
};


// Update data yang sudah ada
exports.updateData = async (id, data) => {
  var { start_at} = data;

  // 1. update data dulu
  const update_data = {
    start_at: start_at,
    nosj: data.nosj,
    keterangan: data.keterangan,
    id_apix_m_driver: data.id_apix_m_driver,
    tglsj: moment(data.tglsj, 'DD MMM YYYY').format('YYYY-MM-DD'),
  };

  // Jalankan query update dengan prepared statement SET ?
  const sql = `UPDATE apix_jadwalmuat SET ? WHERE id = ?`;
  await queryAsync(sql, [update_data, id]);
  
  return { id, table: 'apix_jadwalmuat' };
};

// Hapus data permanen
exports.deleteData = async (id) => {
  await queryAsync('DELETE FROM apix_jadwalmuat WHERE id = ?', [id]);
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.nonaktifData = async (id) => {
  await queryAsync('UPDATE apix_jadwalmuat SET is_active = 0 WHERE id = ?', [id]);
  return { id, table: 'apix_jadwalmuat' };
};

// Nonaktifkan data (ubah is_active jadi 0)
exports.aktifkanData = async (id) => {
  await queryAsync('UPDATE apix_jadwalmuat SET is_active = 1 WHERE id = ?', [id]);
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
          a.nosj
        FROM apix_jadwalmuat AS a
        WHERE a.id = ${filter.id}
        ORDER BY a.id ASC
      `);

      if (!terima_service || terima_service.length === 0) {
        doc.font('Helvetica-Bold').fontSize(14).text('Data tidak ditemukan', 100, 100);
        doc.end();
        return;
      }

      const data = terima_service[0];
      const qrData = data.nosj; 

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
      doc.text('No Surat Jalan:', 0, bottomY + qrSize + 5, {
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

// select2_apix_jadwalmuat
exports.select2_apix_jadwalmuat = async () => {
  const rows = await queryAsync(`
    SELECT 
      a.id,
      CONCAT(a.nosj) nama
    FROM apix_jadwalmuat a
    WHERE a.is_active = 1
    ORDER BY a.nosj ASC
  `);
  return { select2_apix_jadwalmuat: rows };
};


module.exports.print3_QR_PDF = async (res, filter = {}) => {
  return new Promise(async (resolve, reject) => {
    try {
      // 🔹 Ukuran 100mm x 150mm (label/stiker standar ekspedisi)
      const pageWidth = 283;  // 100 mm
      const pageHeight = 425; // 150 mm
      const doc = new PDFDocument({ margin: 10, size: [pageWidth, pageHeight], layout: 'portrait' });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename=qr_label.pdf');

      doc.on('error', err => reject(err));
      res.on('error', err => reject(err));
      doc.on('end', () => resolve());
      doc.pipe(res);

      // === Ambil data utama ===
      const rows = await queryAsync(`
        SELECT 
          a.nosj,
          b.nopol
        FROM apix_jadwalmuat AS a
        LEFT JOIN apix_m_kendaraan b ON b.id = a.id_apix_m_kendaraan
        WHERE a.id = ${filter.id}
        LIMIT 1
      `);

      if (!rows || rows.length === 0) {
        doc.font('Helvetica-Bold').fontSize(14).text('Data tidak ditemukan', 20, 50);
        doc.end();
        return;
      }

      const { nosj, nopol } = rows[0];

      // === QR Buffers untuk header ===
      const qrSJ = await QRCode.toBuffer(nosj);
      const qrNopol = await QRCode.toBuffer(nopol || '-');

      // === QR ukuran dan posisi ===
      const qrSizeTop = 85;
      const qrSizeBottom = 70;
      const spacing = 5;
      const margin = 10;

      const leftX = margin;
      const rightX = pageWidth - qrSizeTop - margin;
      const centerX = (pageWidth - qrSizeTop) / 2;

      // === QR Atas (SJ & Nopol) ===
      const topY = margin;
      doc.image(qrSJ, leftX, topY, { width: qrSizeTop });
      doc.image(qrNopol, rightX, topY, { width: qrSizeTop });

      doc.font('Helvetica-Bold').fontSize(8);
      doc.text(`SJ: ${nosj}`, leftX, topY + qrSizeTop + spacing, { width: qrSizeTop, align: 'center' });
      doc.text(`Nopol: ${nopol || '-'}`, rightX, topY + qrSizeTop + spacing, { width: qrSizeTop, align: 'center' });

      // === Ambil data koli ===
      const koliRows = await queryAsync(`
        SELECT 
          b.kode AS kodekoli
        FROM apix_jadwalmuat_koli a
        LEFT JOIN apix_packinglist b ON b.id = a.id_apix_packinglist
        WHERE a.id_apix_jadwalmuat = ${filter.id}
        ORDER BY a.id ASC
      `);

      if (!koliRows || koliRows.length === 0) {
        doc.font('Helvetica').fontSize(8).text('Tidak ada data Koli', 20, 250);
        doc.end();
        return;
      }

      // === QR Koli (loop 3 per baris) ===
      const startY = topY + qrSizeTop + 45; // jarak dari header ke area koli
      const gapY = qrSizeBottom + 25;        // jarak antar baris
      let currentY = startY;

      for (let i = 0; i < koliRows.length; i += 3) {
        const batch = koliRows.slice(i, i + 3);
        const pos = [
          margin,                                    // kiri
          (pageWidth - qrSizeBottom) / 2,            // tengah
          pageWidth - qrSizeBottom - margin          // kanan
        ];

        for (let j = 0; j < batch.length; j++) {
          const kode = batch[j].kodekoli || '-';
          const qrBuf = await QRCode.toBuffer(kode);

          const x = pos[j];
          doc.image(qrBuf, x, currentY, { width: qrSizeBottom });
          doc.font('Helvetica').fontSize(8);
          doc.text(kode, x, currentY + qrSizeBottom + spacing, { width: qrSizeBottom, align: 'center' });
        }

        // naik ke baris berikutnya
        currentY += gapY;

        // kalau mau auto page break (kalau kebanyakan koli)
        if (currentY + qrSizeBottom + 30 > pageHeight) {
          doc.addPage({ size: [pageWidth, pageHeight], margin: 10 });
          currentY = margin;
        }
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};