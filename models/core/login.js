const db = require('../../utils/db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

module.exports = async function handleLogin(req, res) {
  const { username, password, remember } = req.body;

  try {
    // Ambil settings
    const settingsRes = await new Promise((resolve, reject) => {
      db.query('SELECT blokir_login, max_failed_login FROM settings LIMIT 1', (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });

    const settings = settingsRes[0] || {};
    const blokirLoginAktif = settings.blokir_login === 1;
    const maxFailedLogin = settings.max_failed_login || 6;

    // Ambil user
    const results = await new Promise((resolve, reject) => {
      db.query('SELECT * FROM users WHERE username = ?', [username], (err, results) => {
        if (err) return reject(err);
        resolve(results);
      });
    });

    if (results.length === 0) {
      return res.render('core/login', { message: 'Username tidak ditemukan' });
    }

    const user = results[0];

    // Cek blokir
    if (blokirLoginAktif && user.is_blokir) {
      return res.render('core/login', { message: 'Akun diblokir karena terlalu banyak percobaan gagal' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      // Password salah
      if (blokirLoginAktif) {
        const failed = user.failed_login + 1;
        const isBlokir = failed >= maxFailedLogin ? 1 : 0;

        await new Promise((resolve, reject) => {
          db.query(
            'UPDATE users SET failed_login = ?, is_blokir = ? WHERE id = ?',
            [failed, isBlokir, user.id],
            (err) => {
              if (err) return reject(err);
              resolve();
            }
          );
        });

        const message = isBlokir
          ? `Password salah. Akun diblokir karena percobaan gagal mencapai ${maxFailedLogin}.`
          : `Password salah. Percobaan gagal ke-${failed} dari ${maxFailedLogin}.`;

        return res.render('core/login', { message });
      } else {
        return res.render('core/login', { message: 'Password salah.' });
      }
    }

    // Password benar → login sukses
    // Reset failed login
    await new Promise((resolve, reject) => {
      db.query('UPDATE users SET failed_login = 0 WHERE id = ?', [user.id], (err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    // Set semua session properties yang dibutuhkan dashboard
    req.session.loggedin = true;
    req.session.userId = user.id;
    req.session.userName = user.name;
    req.session.this_user_fullname = user.name;
    req.session.this_user_email = user.email;
    req.session.this_user_photo = user.web_path;

    // Remember me
    if (remember) {
      const token = crypto.randomBytes(64).toString('hex');
      await new Promise((resolve, reject) => {
        db.query('UPDATE users SET remember_token = ? WHERE id = ?', [token, user.id], (err) => {
          if (err) return reject(err);
          resolve();
        });
      });

      res.cookie('remember_token', token, {
        maxAge: 30 * 24 * 60 * 60 * 1000,
        httpOnly: true,
      });
    }

    console.log('Login berhasil, session:', req.session);
    res.redirect('/dashboard');

  } catch (err) {
    console.error('Error saat login:', err);
    res.status(500).render('core/login', { message: 'Terjadi kesalahan server. Silakan coba lagi.' });
  }
};
