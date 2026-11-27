const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Database connection
const dbFile = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbFile, (err) => {
  if (err) {
    console.error('Error opening database', err.message);
  } else {
    console.log('Connected to the SQLite database.');
  }
});

// Initialize DB tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    type TEXT NOT NULL,
    year INTEGER NOT NULL,
    category TEXT NOT NULL,
    price INTEGER DEFAULT 0,
    rating REAL DEFAULT 5.0,
    reviews_count INTEGER DEFAULT 0,
    pages INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending',
    abstract TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    resource_id INTEGER,
    user_name TEXT NOT NULL,
    rating INTEGER NOT NULL,
    comment TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  )`);
});

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Elmyar Backend API is running successfully' });
});

// Get all resources
app.get('/api/resources', (req, res) => {
  db.all('SELECT * FROM resources', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ resources: rows });
  });
});

// Add resource
app.post('/api/resources', (req, res) => {
  const { title, author, type, year, category, price, pages, abstract } = req.body;
  const query = `INSERT INTO resources (title, author, type, year, category, price, pages, abstract, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`;
  db.run(query, [title, author, type, year, category, price || 0, pages || 0, abstract], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ id: this.lastID, message: 'Resource submitted successfully' });
  });
});

// Get settings
app.get('/api/settings', (req, res) => {
  db.all('SELECT * FROM settings', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    const settings = {};
    rows.forEach(row => {
      settings[row.key] = row.value;
    });
    res.json({ settings });
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
