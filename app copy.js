const express = require('express');
const session = require('express-session');
const dotenv = require('dotenv');
const hbs = require('hbs');
const path = require('path');
const fs = require('fs'); // <= Penting, tambahkan ini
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

// Middleware inject data ke res.locals agar bisa diakses di semua view
app.use((req, res, next) => {
  res.locals.userName = req.session.userName || null;
  res.locals.userId = req.session.userId || null;

  if (!req.session.loggedin) {
    res.locals.menus = [];
    res.locals.customize = null;
    return next();
  }

  menusModel.getMenus((err, menus) => {
    if (err) {
      res.locals.menus = [];
    } else {
      const tree = buildMenuTree(menus);
      res.locals.menus = markActiveMenus(tree, req.path);
    }

    const userId = req.session.userId;
    db.query('SELECT * FROM user_customize WHERE id_users = ?', [userId], (err, results) => {
      if (err) {
        console.log(err);
        res.locals.customize = null;
      } else {
        res.locals.customize = results.length > 0 ? results[0] : null;
      }

      next(); // lanjut ke route berikutnya
    });
  });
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
  res.render('core/dashboard');
});

app.get('/menus', isLoggedIn, (req, res) => {
  res.render('core/menus');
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

// Route untuk update customize setting user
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

// app.get('/:page', async (req, res, next) => {
//   const page = req.params.page;

//   // Path model
//   const coreModel = path.join(__dirname, 'models', 'core', `${page}.js`);
//   const customModel = path.join(__dirname, 'models', 'custom', `${page}.js`);

//   // Path view
//   const coreView = path.join(__dirname, 'views', 'core', `${page}.hbs`);
//   const customView = path.join(__dirname, 'views', 'custom', `${page}.hbs`);

//   let modelFile = null;
//   let viewFile = null;

//   // Cari model dulu
//   if (fs.existsSync(coreModel)) {
//     modelFile = coreModel;
//   } else if (fs.existsSync(customModel)) {
//     modelFile = customModel;
//   }

//   // Cari view di core dulu, kalau gak ada coba custom
//   if (fs.existsSync(coreView)) {
//     viewFile = coreView;
//   } else if (fs.existsSync(customView)) {
//     viewFile = customView;
//   }

//   if (modelFile && viewFile) {
//     const model = require(modelFile);

//     let data = {};
//     if (typeof model.getData === 'function') {
//       data = await model.getData();
//     }

//     // Render view dengan path relatif dari folder views
//     // Misal views/core/menus.hbs maka render 'core/menus'
//     // Karena hbs registerPartials dan views sudah default folder views
//     // Jadi perlu path relatif dari 'views' folder
//     const viewRelativePath = path.relative(path.join(__dirname, 'views'), viewFile).replace(/\\/g, '/').replace(/\.hbs$/, '');

//     res.render(viewRelativePath, { ...data });
//   } else {
//     res.status(404).send('Page not found');
//   }
// });


// Universal GET route
app.get('/:page', async (req, res) => {
  const page = req.params.page;
  const coreModel = path.join(__dirname, 'models', 'core', `${page}.js`);
  const customModel = path.join(__dirname, 'models', 'custom', `${page}.js`);
  const coreView = path.join(__dirname, 'views', 'core', `${page}.hbs`);
  const customView = path.join(__dirname, 'views', 'custom', `${page}.hbs`);

  let modelFile = fs.existsSync(coreModel) ? coreModel : fs.existsSync(customModel) ? customModel : null;
  let viewFile = fs.existsSync(coreView) ? coreView : fs.existsSync(customView) ? customView : null;

  if (!modelFile || !viewFile) return res.status(404).send('Page not found');

  const model = require(modelFile);
  const data = typeof model.getData === 'function' ? await model.getData() : {};

  const viewRelativePath = path.relative(path.join(__dirname, 'views'), viewFile).replace(/\\/g, '/').replace(/\.hbs$/, '');
  res.render(viewRelativePath, { ...data });
});

// // Universal POST for insert / update
app.post('/:page', async (req, res) => {
  const page = req.params.page;
  const coreModel = path.join(__dirname, 'models', 'core', `${page}.js`);
  const customModel = path.join(__dirname, 'models', 'custom', `${page}.js`);
  const modelFile = fs.existsSync(coreModel) ? coreModel : fs.existsSync(customModel) ? customModel : null;

  if (!modelFile) return res.status(404).send('Model not found');

  const model = require(modelFile);

  try {
    // Salin semua data dari req.body
    const payload = { ...req.body };

    // Normalisasi nilai checkbox (yang 'on' jadi 1, yang undefined jadi 0)
    for (const key in payload) {
      if (payload[key] === 'on') payload[key] = 1;
      else if (payload[key] === undefined) payload[key] = 0;
    }

    // Pisahkan id dari data lain
    const { id, ...data } = payload;

    if (id && typeof model.updateMenu === 'function') {
      await model.updateMenu(id, data);
    } else if (typeof model.insertMenu === 'function') {
      await model.insertMenu(data);
    } else {
      return res.status(400).send('Fungsi insert/update tidak ditemukan di model');
    }

    res.redirect(`/${page}`);
  } catch (err) {
    console.error(`POST error on /${page}:`, err);
    res.status(500).send('Gagal menyimpan data.');
  }
});


// Universal POST for delete
app.post('/:page/delete/:id', async (req, res) => {
  const page = req.params.page;
  const id = req.params.id;
  const coreModel = path.join(__dirname, 'models', 'core', `${page}.js`);
  const customModel = path.join(__dirname, 'models', 'custom', `${page}.js`);
  const modelFile = fs.existsSync(coreModel) ? coreModel : fs.existsSync(customModel) ? customModel : null;

  if (!modelFile) return res.status(404).send('Model not found');

  const model = require(modelFile);

  try {
    if (typeof model.deleteMenu === 'function') {
      await model.deleteMenu(id);
      res.redirect(`/${page}`);
    } else {
      res.status(400).send('deleteMenu function not found in model');
    }
  } catch (err) {
    console.error(`DELETE error on /${page}/delete/${id}:`, err);
    res.status(500).send('Gagal menghapus data.');
  }
});

// Universal POST for nonaktif (set is_active = 0)
app.post('/:page/nonaktif/:id', async (req, res) => {
  const page = req.params.page;
  const id = req.params.id;
  const coreModel = path.join(__dirname, 'models', 'core', `${page}.js`);
  const customModel = path.join(__dirname, 'models', 'custom', `${page}.js`);
  const modelFile = fs.existsSync(coreModel) ? coreModel : fs.existsSync(customModel) ? customModel : null;

  if (!modelFile) return res.status(404).send('Model not found');

  const model = require(modelFile);

  try {
    if (typeof model.updateMenu === 'function') {
      await model.updateMenu(id, { is_active: 0 });
      res.redirect(`/${page}`);
    } else {
      res.status(400).send('updateMenu function not found in model');
    }
  } catch (err) {
    console.error(`NONAKTIF error on /${page}/nonaktif/${id}:`, err);
    res.status(500).send('Gagal menonaktifkan data.');
  }
});

// Jalankan server di port 5000
app.listen(5000, () => {
  console.log('Server berjalan di http://localhost:5000');
});
