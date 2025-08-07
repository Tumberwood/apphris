const db = require('../../utils/db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

module.exports = async function handleLogin(req, res) {
  const { username, password, remember } = req.body;

  db.query('SELECT * FROM users WHERE username = ?', [username], async (error, results) => {
    if (error) return console.log(error);

    if (results.length === 0) {
      return res.render('login', { message: 'Username tidak ditemukan' });
    }

    const user = results[0];
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (passwordMatch) {
      req.session.loggedin = true;
      req.session.userId = user.id;
      req.session.userName = user.name;

      if (remember) {
        const token = crypto.randomBytes(64).toString('hex');
        db.query('UPDATE users SET remember_token = ? WHERE id = ?', [token, user.id]);
        res.cookie('remember_token', token, {
          maxAge: 30 * 24 * 60 * 60 * 1000, // 30 hari
          httpOnly: true,
        });
      }

      res.redirect('/dashboard');
    } else {
      res.render('login', { message: 'Password salah' });
    }
  });
};
