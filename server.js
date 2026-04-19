const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const session = require('express-session');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'wedding-secret-key-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// Set view engine
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'html');

// Helper: read DB
function readDB() {
  const data = fs.readFileSync(path.join(__dirname, 'data/db.json'), 'utf8');
  return JSON.parse(data);
}

// Helper: write DB
function writeDB(data) {
  fs.writeFileSync(path.join(__dirname, 'data/db.json'), JSON.stringify(data, null, 2));
}

// Auth middleware
function requireAuth(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  res.redirect('/admin/login');
}

// ===================== ROUTES =====================

// Home - Wedding Invitation
app.get('/', (req, res) => {
  const guest = req.query.to || '';
  res.sendFile(path.join(__dirname, 'views/index.html'));
});

// Admin Login Page
app.get('/admin/login', (req, res) => {
  if (req.session && req.session.isAdmin) return res.redirect('/admin');
  res.sendFile(path.join(__dirname, 'views/login.html'));
});

// Admin Login POST
app.post('/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === 'admin123') {
    req.session.isAdmin = true;
    res.json({ success: true });
  } else {
    res.json({ success: false, message: 'Username atau password salah!' });
  }
});

// Admin Logout
app.get('/admin/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/admin/login');
});

// Admin Dashboard
app.get('/admin', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'views/admin.html'));
});

// ===================== API =====================

// GET Settings
app.get('/api/settings', (req, res) => {
  const db = readDB();
  res.json(db.settings);
});

// PUT Settings (admin only)
app.put('/api/settings', requireAuth, (req, res) => {
  const db = readDB();
  db.settings = { ...db.settings, ...req.body };
  writeDB(db);
  res.json({ success: true, message: 'Pengaturan berhasil disimpan!' });
});

// GET Gallery
app.get('/api/gallery', (req, res) => {
  const db = readDB();
  res.json(db.gallery);
});

// POST RSVP
app.post('/api/rsvp', (req, res) => {
  const { name, attendance, guests_count, notes } = req.body;
  if (!name || !attendance) {
    return res.json({ success: false, message: 'Nama dan konfirmasi kehadiran wajib diisi!' });
  }
  const db = readDB();
  const newRsvp = {
    id: Date.now().toString(),
    name,
    attendance,
    guests_count: guests_count || 1,
    notes: notes || '',
    created_at: new Date().toISOString()
  };
  db.rsvp.push(newRsvp);
  writeDB(db);
  res.json({ success: true, message: 'RSVP berhasil dikirim! Terima kasih.' });
});

// GET RSVP list (admin)
app.get('/api/rsvp', requireAuth, (req, res) => {
  const db = readDB();
  res.json(db.rsvp);
});

// DELETE RSVP (admin)
app.delete('/api/rsvp/:id', requireAuth, (req, res) => {
  const db = readDB();
  db.rsvp = db.rsvp.filter(r => r.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// POST Wishes
app.post('/api/wishes', (req, res) => {
  const { name, wish } = req.body;
  if (!name || !wish) {
    return res.json({ success: false, message: 'Nama dan ucapan wajib diisi!' });
  }
  const db = readDB();
  const newWish = {
    id: Date.now().toString(),
    name,
    wish,
    created_at: new Date().toISOString()
  };
  db.wishes.push(newWish);
  writeDB(db);
  res.json({ success: true, message: 'Ucapan berhasil dikirim!' });
});

// GET Wishes
app.get('/api/wishes', (req, res) => {
  const db = readDB();
  res.json(db.wishes.slice().reverse());
});

// DELETE Wish (admin)
app.delete('/api/wishes/:id', requireAuth, (req, res) => {
  const db = readDB();
  db.wishes = db.wishes.filter(w => w.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// GET Guests (admin)
app.get('/api/guests', requireAuth, (req, res) => {
  const db = readDB();
  res.json(db.guests);
});

// POST Guest (admin)
app.post('/api/guests', requireAuth, (req, res) => {
  const { name } = req.body;
  if (!name) return res.json({ success: false, message: 'Nama tamu wajib diisi!' });
  const db = readDB();
  const code = name.replace(/\s+/g, '').toUpperCase().substring(0, 6) + Date.now().toString().slice(-3);
  const newGuest = {
    id: Date.now().toString(),
    name,
    code,
    attended: false
  };
  db.guests.push(newGuest);
  writeDB(db);
  res.json({ success: true, guest: newGuest });
});

// DELETE Guest (admin)
app.delete('/api/guests/:id', requireAuth, (req, res) => {
  const db = readDB();
  db.guests = db.guests.filter(g => g.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// PUT Guest attended (admin)
app.put('/api/guests/:id/attended', requireAuth, (req, res) => {
  const db = readDB();
  const guest = db.guests.find(g => g.id === req.params.id);
  if (guest) {
    guest.attended = req.body.attended;
    writeDB(db);
    res.json({ success: true });
  } else {
    res.json({ success: false, message: 'Tamu tidak ditemukan' });
  }
});

// GET Stats (admin)
app.get('/api/stats', requireAuth, (req, res) => {
  const db = readDB();
  const attended = db.rsvp.filter(r => r.attendance === 'hadir').length;
  const notAttended = db.rsvp.filter(r => r.attendance === 'tidak_hadir').length;
  const totalGuests = db.rsvp.filter(r => r.attendance === 'hadir')
    .reduce((sum, r) => sum + parseInt(r.guests_count || 1), 0);

  res.json({
    total_rsvp: db.rsvp.length,
    attended,
    not_attended: notAttended,
    total_guests: totalGuests,
    total_wishes: db.wishes.length,
    total_guests_list: db.guests.length,
    guests_attended: db.guests.filter(g => g.attended).length
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🌸 Wedding Invitation Server berjalan di http://localhost:${PORT}`);
  console.log(`📋 Admin Panel: http://localhost:${PORT}/admin`);
  console.log(`🔑 Login: admin / admin123\n`);
});
