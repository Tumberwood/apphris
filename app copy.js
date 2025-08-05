const express = require('express');
const session = require('express-session');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const hbs = require('hbs');
const path = require('path');

hbs.registerPartials(path.join(__dirname, 'views/layouts'));
// Session setup
app.use(session({
  secret: 'secret_key_anda',
  resave: false,
  saveUninitialized: true
}));

// Middleware untuk set user di locals agar partial bisa akses {{user}}
app.use((req, res, next) => {
  res.locals.user = req.session.userName || null;
  next();
});

// View engine
app.set('view engine', 'hbs');

// Middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use('/public', express.static(path.join(__dirname, 'public')));

// Middleware session check
function isLoggedIn(req, res, next) {
  if (req.session.loggedin) {
    next();
  } else {
    res.redirect('/login');
  }
}
function redirectIfLoggedIn(req, res, next) {
  if (req.session.loggedin) {
    return res.redirect('/dashboard');
  }
  next();
}

//route if login
app.get('/', redirectIfLoggedIn, (req, res) => res.render('index'));
app.get('/register', redirectIfLoggedIn, (req, res) => res.render('register'));
app.get('/login', redirectIfLoggedIn, (req, res) => res.render('login'));

app.get('/dashboard', isLoggedIn, (req, res) => {
  res.render('dashboard', {
    userName: req.session.userName,
    user: req.session.userName   // tambahkan ini
  });
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

// Route actions
const handleRegister = require('./models/register');
const handleLogin = require('./models/login');

app.post('/auth/register', handleRegister);
app.post('/auth/login', handleLogin);

app.listen(5000, () => {
  console.log('Server berjalan di http://localhost:5000');
});
