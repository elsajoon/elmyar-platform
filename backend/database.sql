-- Elmyar Platform PostgreSQL Database Schema

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user', -- 'admin', 'user'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    token_hash CHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS resources (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    author VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL, -- 'مقاله علمی', 'کتاب الکترونیک', etc.
    year INTEGER NOT NULL,
    category VARCHAR(255) NOT NULL,
    price INTEGER DEFAULT 0,
    rating NUMERIC(3,2) DEFAULT 5.00,
    reviews_count INTEGER DEFAULT 0,
    pages INTEGER DEFAULT 0,
    status VARCHAR(50) DEFAULT 'pending', -- 'approved', 'pending', 'rejected'
    abstract TEXT,
    file_key VARCHAR(500), -- S3 file path / key
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS purchases (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    resource_id INTEGER REFERENCES resources(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL,
    authority VARCHAR(255),
    ref_id VARCHAR(255),
    status VARCHAR(50) DEFAULT 'pending', -- 'success', 'failed', 'pending'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS purchases_authority_unique_idx
    ON purchases (authority)
    WHERE authority IS NOT NULL;
CREATE INDEX IF NOT EXISTS purchases_user_id_idx ON purchases (user_id);
CREATE INDEX IF NOT EXISTS purchases_resource_id_idx ON purchases (resource_id);

CREATE TABLE IF NOT EXISTS forum_posts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    user_name VARCHAR(255) NOT NULL,
    title VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(255),
    likes INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS forum_posts_user_id_idx ON forum_posts (user_id);

CREATE TABLE IF NOT EXISTS site_settings (
    key VARCHAR(255) PRIMARY KEY,
    value TEXT
);

CREATE TABLE IF NOT EXISTS tickets (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    user_name VARCHAR(255) NOT NULL,
    subject VARCHAR(500) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'open', -- 'open', 'answered', 'closed'
    admin_reply TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS resources_user_id_idx ON resources (user_id);
CREATE INDEX IF NOT EXISTS tickets_user_id_idx ON tickets (user_id);

-- Default site settings
INSERT INTO site_settings (key, value) VALUES ('platform_name', 'علم‌یار | مرجع تخصصی منابع دانشگاهی') ON CONFLICT (key) DO NOTHING;
INSERT INTO site_settings (key, value) VALUES ('theme_palette', 'indigo') ON CONFLICT (key) DO NOTHING;
