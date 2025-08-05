const express = require('express');
const session = require('express-session');
const dotenv = require('dotenv');
const hbs = require('hbs');
const path = require('path');
const menusModel = require('./models/core/menus');
const db = require('./utils/db');

dotenv.config();

const app = express();

// Setup partials layout untuk hbs
hbs.registerPartials(path.join(__dirname, 'views/layouts'));

// Helper untuk debugging JSON di template hbs
hbs.registerHelper('json', function(context) {
  return JSON.stringify(context, null, 2);
});

// Fungsi ubah array flat menu jadi tree berdasarkan parent-child relationship
function buildMenuTree(menus) {
  const map = {};
  const roots = [];

  menus.forEach(menu => {
    map[menu.id] = { ...menu, children: [] };
  });

  menus.forEach(menu => {
    if (menu.parent === 0) {
      roots.push(map[menu.id]);
    } else if (map[menu.parent]) {
      map[menu.parent].children.push(map[menu.id]);
    }
  });

  return roots;
}

// Fungsi untuk tandai menu aktif berdasarkan current path
function markActiveMenus(menus, currentPath) {
  return menus.map(menu => {
    const isActive = menu.link === currentPath;

    const children = (menu.children || []).map(child => ({
      ...child,
      active: child.link === currentPath
    }));

    const parentActive = children.some(child => child.active);

    return {
      ...menu,
      active: isActive || parentActive,
      children
    };
  });
}

// Set view engine ke hbs
app.set('view engine', 'hbs');

// Middleware untuk parsing form URL-encoded dan JSON
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Folder statis untuk public assets
app.use('/public', express.static(path.join(__dirname, 'public')));

// Session setup
app.use(session({
  secret: process.env.SESSION_SECRET || 'secret_key_anda',
  resave: false,
  saveUninitialized: true,
}));

// Middleware inject data user dan menus ke res.locals agar bisa diakses di semua view
app.use((req, res, next) => {
  res.locals.user = req.session.userName || null;

  if (req.session.loggedin) {
    menusModel.getMenus((err, menus) => {
      if (err) {
        res.locals.menus = [];
        return next();
      }

      const tree = buildMenuTree(menus);
      res.locals.menus = markActiveMenus(tree, req.path);
      next();
    });
  } else {
    res.locals.menus = [];
    next();
  }
});

// Middleware cek apakah user sudah login
function isLoggedIn(req, res, next) {
  if (req.session.loggedin) return next();
  res.redirect('/login');
}

// Middleware redirect jika user sudah login supaya tidak bisa akses halaman login/register
function redirectIfLoggedIn(req, res, next) {
  if (req.session.loggedin) return res.redirect('/dashboard');
  next();
}

// Routes halaman utama dan autentikasi
app.get('/', redirectIfLoggedIn, (req, res) => res.render('core/index'));
app.get('/register', redirectIfLoggedIn, (req, res) => res.render('core/register'));
app.get('/login', redirectIfLoggedIn, (req, res) => res.render('core/login'));

app.get('/dashboard', isLoggedIn, (req, res) => {
  const userId = req.session.userId;

  db.query('SELECT * FROM user_customize WHERE id_users = ?', [userId], (err, results) => {
    if (err) {
      console.log(err);
      return res.render('core/dashboard', {
        userName: req.session.userName,
        customize: null,
        message: 'Gagal mengambil data user customize'
      });
    }

    const customizeData = results.length > 0 ? results[0] : null;

    res.render('core/dashboard', {
      userName: req.session.userName,
      customize: customizeData,
    });
  });
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

// Import handler register dan login dari model
const handleRegister = require('./models/core/register');
const handleLogin = require('./models/core/login');

// Routes untuk proses register dan login
app.post('/auth/register', handleRegister);
app.post('/auth/login', handleLogin);

// Jalankan server di port 5000
app.listen(5000, () => {
  console.log('Server berjalan di http://localhost:5000');
});

app.post('/update-customize', isLoggedIn, (req, res) => {
  const userId = req.session.userId;
  const { key, value } = req.body;

  // Validasi input (supaya gak sembarang kolom)
  const allowedKeys = [
    'dark_mode', 'layout_navbar_fixed', 'dropdown_legacy', 'no_border', 'sidebar_collapse',
    'layout_fixed', 'sidebar_mini', 'sidebar_mini_md', 'sidebar_mini_xs',
    'nav_flat', 'nav_legacy', 'nav_compact', 'nav_child_indent', 'nav_collapse_hide_child',
    'sidebar_no_expand', 'layout_footer_fixed'
  ];

  if (!allowedKeys.includes(key)) {
    return res.status(400).send('Invalid key');
  }

  const sql = `UPDATE user_customize SET ${key} = ? WHERE id_users = ?`;
  db.query(sql, [value, userId], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Update failed');
    }
    res.send('OK');
  });
});
