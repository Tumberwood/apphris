const db = require('../utils/db');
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

    db.query('INSERT INTO users SET ?', { name, username, email, password: hashedPassword }, (err) => {
      if (err) return console.log(err);
      res.render('register', { message: 'Registrasi berhasil!' });
    });
  });
};
