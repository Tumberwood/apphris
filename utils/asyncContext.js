const { AsyncLocalStorage } = require('async_hooks');
const db = require('../utils/db');

const asyncLocalStorage = new AsyncLocalStorage();

// Ambil userId dari context
function getUserId() {
  const store = asyncLocalStorage.getStore();
  return store ? store.get('userId') : null;
}

// Wrapper query async
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

// Ambil hak akses user
async function hakakses_user() {
  const id_users = getUserId() || 0;
  const rows = await queryAsync(`
    WITH hak_akses AS (
      SELECT
          a.id id_users,
          GROUP_CONCAT(DISTINCT h.id_permissions) AS arr_permissions,
          GROUP_CONCAT(DISTINCT IFNULL(b.id_company_m, 0)) AS hak_company_m,
          GROUP_CONCAT(DISTINCT IFNULL(c.id_cabang_m, 0)) AS hak_cabang_m,
          GROUP_CONCAT(DISTINCT IFNULL(d.id_divisi_m, 0)) AS hak_divisi_m,
          GROUP_CONCAT(DISTINCT IFNULL(e.id_departemen_m, 0)) AS hak_departemen_m,
          GROUP_CONCAT(DISTINCT IFNULL(f.id_jabatan_m, 0)) AS hak_jabatan_m,
          GROUP_CONCAT(DISTINCT IFNULL(g.id_level_m, 0)) AS hak_level_m

      FROM users a
      LEFT JOIN users_permissions h ON h.id_users = a.id
      LEFT JOIN users_company_m b ON b.id_users = a.id AND b.is_active = 1
      LEFT JOIN users_cabang_m c ON c.id_users = a.id AND c.is_active = 1
      LEFT JOIN users_divisi_m d ON d.id_users = a.id AND d.is_active = 1
      LEFT JOIN users_departemen_m e ON e.id_users = a.id AND e.is_active = 1
      LEFT JOIN users_jabatan_m f ON f.id_users = a.id AND f.is_active = 1
      LEFT JOIN users_level_m g ON g.id_users = a.id AND g.is_active = 1
      GROUP BY a.id
    )
    SELECT *,
      CASE
        WHEN FIND_IN_SET('7', arr_permissions) > 0 THEN "all"
        ELSE "self"
      END AS hak_akses
    FROM hak_akses
    WHERE id_users = ?
  `, [id_users]);

  return rows[0] || {};
}

module.exports = {
  asyncLocalStorage,
  getUserId,
  hakakses_user,
};
