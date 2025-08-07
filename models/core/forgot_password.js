const db = require('../../utils/db');
const crypto = require('crypto');
const bcrypt = require('bcryptjs'); // Ganti dari 'bcrypt' ke 'bcryptjs'
const nodemailer = require('nodemailer');
const util = require('util');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER, // email pengirim
    pass: process.env.EMAIL_PASS, // password aplikasi atau token
  },
});

// promisify query supaya bisa pakai async/await
const query = util.promisify(db.query).bind(db);

module.exports = {
  sendResetEmail: async (email) => {
    try {
      const users = await query('SELECT id, email FROM users WHERE email = ?', [email]);
      if (users.length === 0) {
        return { success: false, message: 'Email tidak ditemukan' };
      }

      const user = users[0];
      const token = crypto.randomBytes(32).toString('hex');
      const expireAt = new Date(Date.now() + 60 * 60 * 1000); // 1 jam kedepan

      // Gunakan INSERT ... ON DUPLICATE KEY UPDATE dengan catatan
      // password_resets harus punya UNIQUE KEY di kolom user_id
      await query(
        `INSERT INTO password_resets (user_id, token, expire_at)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE token = VALUES(token), expire_at = VALUES(expire_at)`,
        [user.id, token, expireAt]
      );

      const resetUrl = `${process.env.BASE_URL}/forgot-password/reset/${token}`;

      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: 'Reset Password',
        html: `
          <p>Anda menerima email ini karena ada permintaan reset password.</p>
          <p>Klik tautan berikut untuk reset password Anda:</p>
          <p><a href="${resetUrl}">${resetUrl}</a></p>
          <p>Link ini berlaku selama 1 jam.</p>
        `,
      });

      return { success: true };
    } catch (err) {
      console.error('sendResetEmail error:', err);
      return { success: false, message: 'Gagal mengirim email' };
    }
  },

  verifyToken: async (token) => {
    try {
      const rows = await query(
        'SELECT * FROM password_resets WHERE token = ? AND expire_at > NOW()',
        [token]
      );
      return rows.length > 0;
    } catch (err) {
      console.error('verifyToken error:', err);
      return false;
    }
  },

  resetPassword: async (token, newPassword) => {
    try {
      const rows = await query(
        'SELECT * FROM password_resets WHERE token = ? AND expire_at > NOW()',
        [token]
      );
      if (rows.length === 0) {
        return { success: false, message: 'Token tidak valid atau sudah kadaluarsa' };
      }

      const reset = rows[0];
      const hashed = await bcrypt.hash(newPassword, 10);

      await query('UPDATE users SET password = ? WHERE id = ?', [hashed, reset.user_id]);

      await query('DELETE FROM password_resets WHERE token = ?', [token]);

      return { success: true };
    } catch (err) {
      console.error('resetPassword error:', err);
      return { success: false, message: 'Gagal mengubah password' };
    }
  },
};
