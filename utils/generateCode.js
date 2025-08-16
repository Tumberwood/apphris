const db = require('./db');

class ActivityLogger {
  constructor(tableName, locals = {}) {
    this.tableName = tableName;
    this.created_by = locals.userId || null;
    this.username = locals.userName || null;
  }

  async log(kode, id_transaksi = 0, keterangan = '') {
    try {
      // Ambil data baris sesuai id_transaksi
      const dataRows = await this.getRowData(id_transaksi);
      let jsonData = dataRows ? JSON.stringify(dataRows) : '{}';

      // Gabungkan keterangan manual dan data json (bisa sesuaikan format)
      const fullKeterangan = keterangan ? `${keterangan} | Data: ${jsonData}` : `Data: ${jsonData}`;

      const sql = `
        INSERT INTO activity_log (id_transaksi, kode, nama, keterangan, created_by, username)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      const params = [
        id_transaksi,
        kode,
        this.tableName,
        fullKeterangan,
        this.created_by,
        this.username
      ];

      await queryAsync(sql, params);
    } catch (err) {
      console.error('[ActivityLogger] Gagal log activity:', err);
    }
  }

  // Helper: ambil satu baris data berdasar primary key id
  async getRowData(id) {
    if (!id || id === 0) return null;

    // Berhati-hati agar nama tabel valid dan tidak inject sql langsung (disarankan whitelist)
    // Untuk contoh sederhana:
    const sql = `SELECT * FROM \`${this.tableName}\` WHERE id = ? LIMIT 1`;
    const rows = await queryAsync(sql, [id]);
    return rows[0] || null;
  }
}

// Helper untuk query async
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

module.exports = ActivityLogger;
