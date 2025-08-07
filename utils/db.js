const mysql = require('mysql');
const dotenv = require('dotenv');
const util = require('util');

dotenv.config();

const pool = mysql.createPool({
  connectionLimit: 10,
  host: process.env.DATABASE_HOST || 'localhost',
  user: process.env.DATABASE_USER || 'root',
  password: process.env.DATABASE_PASSWORD || '',
  database: process.env.DATABASE || 'solusi_baru_db',
});

pool.getConnection((err, connection) => {
  if (err) {
    console.error('MySQL connection error:', err);
  } else {
    console.log('MySQL connected!');
    connection.release();
  }
});

// Promisify pool.query supaya bisa pakai async/await
pool.query = util.promisify(pool.query);

module.exports = pool;
