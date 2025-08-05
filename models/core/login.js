const db = require('../../utils/db');
const bcrypt = require('bcryptjs');

module.exports = async function handleLogin(req, res) {
  const { username, password } = req.body;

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
      res.redirect('/dashboard');
    } else {
      res.render('login', { message: 'Password salah' });
    }
  });
};
