const db = require('../../utils/db');
const bcrypt = require('bcryptjs');

module.exports = async function handleRegister(req, res) {
  const { name, username, email, password, password_confirm } = req.body;

  db.query('SELECT username FROM users WHERE username = ?', [username], async (error, result) => {
    if (error) return console.log(error);

    if (result.length > 0) {
      return res.render('register', { message: 'Username sudah terdaftar' });
    } else if (password !== password_confirm) {
      return res.render('register', { message: 'Password tidak cocok' });
    }

    const hashedPassword = await bcrypt.hash(password, 8);

    // Insert ke tabel users
    db.query('INSERT INTO users SET ?', { name, username, email, password: hashedPassword }, (err, result) => {
      if (err) return console.log(err);

      const insertedUserId = result.insertId; // <--- dapatkan id terakhir

      // Insert ke tabel user_customize
      db.query('INSERT INTO user_customize SET ?', { id_users: insertedUserId }, (err2) => {
        if (err2) return console.log(err2);

        // Semua berhasil
        res.render('core/register', { message: 'Registrasi berhasil!' });
      });
    });
  });
};
