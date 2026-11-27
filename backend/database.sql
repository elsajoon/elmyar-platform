-- Elmyar Platform Database Schema (SQLite / SQL compatible)

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user', -- 'admin', 'user'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    type TEXT NOT NULL, -- 'مقاله علمی', 'کتاب الکترونیک', etc.
    year INTEGER NOT NULL,
    category TEXT NOT NULL,
    price INTEGER DEFAULT 0,
    rating REAL DEFAULT 5.0,
    reviews_count INTEGER DEFAULT 0,
    pages INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending', -- 'approved', 'pending', 'rejected'
    abstract TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    resource_id INTEGER,
    user_name TEXT NOT NULL,
    rating INTEGER NOT NULL,
    comment TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
);

-- Insert default settings
INSERT OR IGNORE INTO settings (key, value) VALUES ('platform_name', 'سامانه علمی و پژوهشی علمیار');
INSERT OR IGNORE INTO settings (key, value) VALUES ('theme_palette', 'indigo');
