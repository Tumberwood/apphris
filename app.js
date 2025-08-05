const express = require('express');
const session = require('express-session');
const dotenv = require('dotenv');
const hbs = require('hbs');
const path = require('path');
const menusModel = require('./models/menus'); // pastikan sudah ada

dotenv.config();

const app = express();

// Setup partials
hbs.registerPartials(path.join(__dirname, 'views/layouts'));

// Helper untuk debug json di HBS
hbs.registerHelper('json', function(context) {
  return JSON.stringify(context, null, 2);
});

// Fungsi buat ubah array menu flat jadi tree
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

// Fungsi untuk menandai menu yang aktif berdasarkan req.path
function markActiveMenus(menus, currentPath) {
  return menus.map(menu => {
    // cek menu utama aktif jika link sama dengan currentPath
    const isActive = menu.link === currentPath;

    // cek anak-anak menu, tandai yang aktif juga
    const children = (menu.children || []).map(child => ({
      ...child,
      active: child.link === currentPath
    }));

    // jika ada anak yang aktif, parent juga aktif
    const parentActive = children.some(child => child.active);

    return {
      ...menu,
      active: isActive || parentActive,
      children
    };
  });
}

// View engine
app.set('view engine', 'hbs');

// Middleware parsing
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Static folder
app.use('/public', express.static(path.join(__dirname, 'public')));

// Session setup
app.use(session({
  secret: 'secret_key_anda',
  resave: false,
  saveUninitialized: true
}));

// Middleware inject user & menus ke res.locals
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

// Middleware auth
function isLoggedIn(req, res, next) {
  if (req.session.loggedin) next();
  else res.redirect('/login');
}

function redirectIfLoggedIn(req, res, next) {
  if (req.session.loggedin) return res.redirect('/dashboard');
  next();
}

// Routes
app.get('/', redirectIfLoggedIn, (req, res) => res.render('index'));
app.get('/register', redirectIfLoggedIn, (req, res) => res.render('register'));
app.get('/login', redirectIfLoggedIn, (req, res) => res.render('login'));

app.get('/dashboard', isLoggedIn, (req, res) => {
  // menus sudah ada di res.locals
  res.render('dashboard', {
    userName: req.session.userName
  });
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

// Auth handlers (sesuaikan dengan model kamu)
const handleRegister = require('./models/register');
const handleLogin = require('./models/login');

app.post('/auth/register', handleRegister);
app.post('/auth/login', handleLogin);

app.listen(5000, () => {
  console.log('Server berjalan di http://localhost:5000');
});
