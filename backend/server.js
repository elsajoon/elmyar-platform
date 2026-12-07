const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const multer = require('multer');
const { rateLimit } = require('express-rate-limit');
const OpenAI = require('openai');
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const axios = require('axios');

dotenv.config();

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be configured before starting the server.');
}
if (process.env.NODE_ENV === 'production') {
  const requiredProductionVariables = [
    'DATABASE_URL',
    'FRONTEND_URL',
    'S3_REGION',
    'S3_ENDPOINT',
    'S3_BUCKET_NAME',
    'S3_ACCESS_KEY_ID',
    'S3_SECRET_ACCESS_KEY',
    'ZARINPAL_MERCHANT_ID',
    'ZARINPAL_SANDBOX'
  ];
  const missingVariables = requiredProductionVariables.filter(name => !String(process.env[name] || '').trim());
  if (missingVariables.length > 0) {
    throw new Error(`Missing required production environment variables: ${missingVariables.join(', ')}`);
  }
}
const allowedFrontendOrigins = new Set(
  (process.env.FRONTEND_URL || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
);
if (allowedFrontendOrigins.size === 0) {
  throw new Error('FRONTEND_URL must be configured before starting the server.');
}

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map(email => email.trim().toLowerCase())
    .filter(Boolean)
);

const isConfiguredAdminEmail = email => ADMIN_EMAILS.has(String(email || '').trim().toLowerCase());
const isValidAdminRegistrationSecret = candidate => {
  const expectedSecret = process.env.ADMIN_REGISTRATION_SECRET;
  if (!expectedSecret || typeof candidate !== 'string') return false;

  const candidateBuffer = Buffer.from(candidate);
  const expectedBuffer = Buffer.from(expectedSecret);
  return candidateBuffer.length === expectedBuffer.length
    && crypto.timingSafeEqual(candidateBuffer, expectedBuffer);
};

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedFrontendOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true
}));
app.use(express.json({ limit: '64kb' }));

const respondWithInternalError = (res, error, context) => {
  console.error(context, error);
  return res.status(500).json({ error: 'خطای داخلی سرور رخ داد.' });
};

const createRateLimiter = limit => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({
    error: 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.'
  })
});

const loginRateLimiter = createRateLimiter(10);
const registerRateLimiter = createRateLimiter(5);
const forgotPasswordRateLimiter = createRateLimiter(5);
const resetPasswordRateLimiter = createRateLimiter(5);
const supportChatRateLimiter = createRateLimiter(10);

const aiBaseUrl = process.env.AI_BASE_URL || 'https://api.avalai.ir/v1';
const aiModel = process.env.AI_MODEL || 'gemini-2.5-flash';
const aiApiKey = process.env.AI_API_KEY?.trim() || process.env.DEEPSEEK_API_KEY?.trim();
const aiClient = aiApiKey
  ? new OpenAI({ baseURL: aiBaseUrl, apiKey: aiApiKey })
  : null;
const isDeepSeekProvider = /api\.deepseek\.com/i.test(aiBaseUrl);
const supportKnowledge = fs.readFileSync(path.join(__dirname, 'support-knowledge.md'), 'utf8').trim();

// PostgreSQL Pool Connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const passwordResetSchemaReady = pool.query(`
  CREATE TABLE IF NOT EXISTS password_reset_tokens (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    token_hash CHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`).then(() => null).catch(err => {
  console.error('Error creating password reset token table', err);
  return err;
});

pool.connect((err, client, release) => {
  if (err) {
    console.error('Error acquiring client connection to PostgreSQL', err.stack);
  } else {
    console.log('Successfully connected to PostgreSQL database.');
    release();
  }
});

// S3 Client Configuration (Arvan Cloud / AWS S3)
const s3Client = new S3Client({
  region: process.env.NODE_ENV === 'production'
    ? process.env.S3_REGION
    : (process.env.S3_REGION || 'us-east-1'),
  endpoint: process.env.NODE_ENV === 'production'
    ? process.env.S3_ENDPOINT
    : (process.env.S3_ENDPOINT || 'https://s3.ir-thr-at1.arvanstorage.ir'),
  credentials: process.env.NODE_ENV === 'production'
    ? {
        accessKeyId: process.env.S3_ACCESS_KEY_ID,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY
      }
    : {
        accessKeyId: process.env.S3_ACCESS_KEY_ID || 'mock_access_key',
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || 'mock_secret_key'
      },
  forcePathStyle: true,
});

const upload = multer({ storage: multer.memoryStorage() });

const AUTH_COOKIE_NAME = 'elmyar_auth';

const parseCookies = cookieHeader => {
  const cookies = {};
  for (const part of String(cookieHeader || '').split(';')) {
    const separatorIndex = part.indexOf('=');
    if (separatorIndex < 0) continue;
    const name = part.slice(0, separatorIndex).trim();
    const value = part.slice(separatorIndex + 1).trim();
    if (name) cookies[name] = decodeURIComponent(value);
  }
  return cookies;
};

const setAuthCookie = (res, token) => {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie',
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${7 * 24 * 60 * 60}; SameSite=Lax${secure}`
  );
};

const clearAuthCookie = res => {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie',
    `${AUTH_COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax${secure}`
  );
};

// Middleware: Authenticate JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const bearerToken = authHeader && authHeader.split(' ')[1];
  const cookieToken = parseCookies(req.headers.cookie)[AUTH_COOKIE_NAME];
  const token = bearerToken || cookieToken;
  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, process.env.JWT_SECRET, async (err, tokenUser) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    try {
      const result = await pool.query(
        'SELECT id, name, email, role FROM users WHERE id = $1',
        [tokenUser.id]
      );
      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'User account no longer exists' });
      }

      req.user = result.rows[0];
      next();
    } catch (dbError) {
      return respondWithInternalError(res, dbError, 'Error loading authenticated user');
    }
  });
};

// Middleware: Admin Authorization
const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Admin privileges required' });
  }
};

// ==================== AUTH ROUTES ====================
app.post('/api/auth/register', registerRateLimiter, async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { name, email, password, adminSecret } = body;
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (normalizedName.length < 1 || normalizedName.length > 255) {
      return res.status(400).json({ error: 'نام باید بین ۱ تا ۲۵۵ نویسه باشد.' });
    }
    if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ error: 'نشانی ایمیل معتبر نیست.' });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'رمز عبور باید بین ۸ تا ۱۲۸ نویسه باشد.' });
    }

    const isAdminEmail = isConfiguredAdminEmail(normalizedEmail);
    if (isAdminEmail && !isValidAdminRegistrationSecret(adminSecret)) {
      return res.status(403).json({ error: 'کد فعال‌سازی مدیر نامعتبر است.' });
    }

    const role = isAdminEmail ? 'admin' : 'user';
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
      [normalizedName, normalizedEmail, hashedPassword, role]
    );
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    setAuthCookie(res, token);
    res.json({ token, user });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error registering user');
  }
});

app.post('/api/auth/login', loginRateLimiter, async (req, res) => {
  try {
    const { email, password, adminSecret } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const result = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [normalizedEmail]);
    if (result.rows.length === 0) return res.status(400).json({ error: 'User not found' });

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid password' });

    if (isConfiguredAdminEmail(user.email) && user.role !== 'admin') {
      if (!isValidAdminRegistrationSecret(adminSecret)) {
        return res.status(403).json({ error: 'برای فعال‌سازی اولیهٔ دسترسی مدیر، کد فعال‌سازی لازم است.' });
      }

      const updatedUser = await pool.query(
        'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role',
        ['admin', user.id]
      );
      if (updatedUser.rows.length === 0) return res.status(404).json({ error: 'User not found' });
      Object.assign(user, updatedUser.rows[0]);
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    setAuthCookie(res, token);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error logging in user');
  }
});

app.post('/api/auth/forgot-password', forgotPasswordRateLimiter, async (req, res) => {
  try {
    const schemaError = await passwordResetSchemaReady;
    if (schemaError) return res.status(503).json({ error: 'Password recovery is temporarily unavailable.' });

    const email = String(req.body?.email || '').trim().toLowerCase();
    const response = { message: 'اگر حسابی با این ایمیل وجود داشته باشد، کد بازیابی صادر شده است.' };
    const userResult = await pool.query('SELECT id FROM users WHERE LOWER(email) = $1', [email]);
    if (userResult.rows.length > 0) {
      const userId = userResult.rows[0].id;
      const resetToken = crypto.randomBytes(16).toString('base64url');
      const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

      await pool.query(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, NOW() + INTERVAL '15 minutes')
         ON CONFLICT (user_id) DO UPDATE
         SET token_hash = EXCLUDED.token_hash,
             expires_at = EXCLUDED.expires_at,
             created_at = NOW()`,
        [userId, tokenHash]
      );

      if (process.env.NODE_ENV !== 'production') response.resetToken = resetToken;
    }

    res.json(response);
  } catch (err) {
    return respondWithInternalError(res, err, 'Error requesting password reset');
  }
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/logout', authenticateToken, (req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Logged out successfully' });
});

app.post('/api/auth/reset-password', resetPasswordRateLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const resetToken = req.body?.token;
  const newPassword = req.body?.newPassword;
  if (typeof resetToken !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(resetToken)) {
    return res.status(400).json({ error: 'کد بازیابی نامعتبر یا منقضی شده است.' });
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({ error: 'رمز جدید باید بین ۸ تا ۱۲۸ نویسه باشد.' });
  }

  let client;
  let transactionStarted = false;
  try {
    const schemaError = await passwordResetSchemaReady;
    if (schemaError) return res.status(503).json({ error: 'Password recovery is temporarily unavailable.' });

    client = await pool.connect();
    await client.query('BEGIN');
    transactionStarted = true;
    const result = await client.query(
      `SELECT u.id, reset.token_hash, reset.expires_at
       FROM users u
       JOIN password_reset_tokens reset ON reset.user_id = u.id
       WHERE LOWER(u.email) = $1
       FOR UPDATE OF reset`,
      [email]
    );

    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
    const storedHash = result.rows[0]?.token_hash?.trim();
    const tokenMatches = storedHash
      && crypto.timingSafeEqual(Buffer.from(tokenHash, 'hex'), Buffer.from(storedHash, 'hex'));
    if (!result.rows[0] || !tokenMatches || new Date(result.rows[0].expires_at).getTime() <= Date.now()) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(400).json({ error: 'کد بازیابی نامعتبر یا منقضی شده است.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await client.query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, result.rows[0].id]);
    await client.query('DELETE FROM password_reset_tokens WHERE user_id = $1', [result.rows[0].id]);
    await client.query('COMMIT');
    transactionStarted = false;
    res.json({ message: 'رمز عبور با موفقیت تغییر کرد.' });
  } catch (err) {
    if (client && transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Error rolling back password reset', rollbackError);
      }
    }
    return respondWithInternalError(res, err, 'Error resetting password');
  } finally {
    if (client) client.release();
  }
});

app.get('/api/admin/users', authenticateToken, isAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users ORDER BY id ASC'
    );
    res.json({ users: result.rows });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error fetching admin users');
  }
});

app.patch('/api/admin/users/:id/role', authenticateToken, isAdmin, async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId < 1) {
      return res.status(400).json({ error: 'Invalid user id' });
    }

    if (req.body?.role !== 'admin') {
      return res.status(400).json({ error: 'Only promotion to admin is supported' });
    }

    const result = await pool.query(
      'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role, created_at',
      ['admin', userId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ user: result.rows[0] });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error promoting user');
  }
});

app.post('/api/admin/users/:id/reset-password', authenticateToken, isAdmin, async (req, res) => {
  const userId = Number(req.params.id);
  const newPassword = req.body?.newPassword;
  if (!Number.isInteger(userId) || userId < 1) {
    return res.status(400).json({ error: 'Invalid user id' });
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({ error: 'رمز جدید باید بین ۸ تا ۱۲۸ نویسه باشد.' });
  }

  let client;
  let transactionStarted = false;
  try {
    const schemaError = await passwordResetSchemaReady;
    if (schemaError) return res.status(503).json({ error: 'Password recovery is temporarily unavailable.' });

    client = await pool.connect();
    await client.query('BEGIN');
    transactionStarted = true;
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const result = await client.query(
      'UPDATE users SET password = $1 WHERE id = $2 RETURNING id, name, email',
      [hashedPassword, userId]
    );
    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(404).json({ error: 'User not found' });
    }

    await client.query('DELETE FROM password_reset_tokens WHERE user_id = $1', [userId]);
    await client.query('COMMIT');
    transactionStarted = false;
    res.json({ user: result.rows[0], message: 'رمز عبور کاربر به‌روزرسانی شد.' });
  } catch (err) {
    if (client && transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Error rolling back admin password reset', rollbackError);
      }
    }
    return respondWithInternalError(res, err, 'Error resetting user password as admin');
  } finally {
    if (client) client.release();
  }
});

// ==================== RESOURCES & UPLOAD ROUTES ====================
app.get('/api/resources', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM resources ORDER BY id DESC');
    res.json({ resources: result.rows });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error fetching resources');
  }
});

app.post('/api/resources', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    const { title, author, type, year, category, price, pages, abstract } = req.body;
    let fileKey = null;

    if (req.file) {
      fileKey = `resources/${Date.now()}-${req.file.originalname}`;
      const uploadParams = {
        Bucket: process.env.NODE_ENV === 'production'
          ? process.env.S3_BUCKET_NAME
          : (process.env.S3_BUCKET_NAME || 'elmyar-storage'),
        Key: fileKey,
        Body: req.file.buffer,
        ContentType: req.file.mimetype,
      };
      await s3Client.send(new PutObjectCommand(uploadParams));
    }

    const query = `INSERT INTO resources (title, author, type, year, category, price, pages, status, abstract, file_key, user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`;
    const values = [title, author, type, year, category, price || 0, pages || 0, req.user.role === 'admin' ? 'approved' : 'pending', abstract, fileKey, req.user.id];
    
    const result = await pool.query(query, values);
    res.json({ resource: result.rows[0], message: 'Resource submitted successfully' });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error creating resource');
  }
});

// Admin: Approve / Reject Resource
app.patch('/api/resources/:id/status', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'approved', 'rejected'
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid resource status' });
    }
    const result = await pool.query('UPDATE resources SET status = $1 WHERE id = $2 RETURNING *', [status, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Resource not found' });
    res.json({ resource: result.rows[0], message: 'Resource status updated successfully' });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error updating resource status');
  }
});

// Pre-signed Secure Download URL (30 minutes expiry)
app.get('/api/resources/:id/download', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const resourceResult = await pool.query('SELECT * FROM resources WHERE id = $1', [id]);
    if (resourceResult.rows.length === 0) return res.status(404).json({ error: 'Resource not found' });

    const resource = resourceResult.rows[0];

    // Check if free or purchased by user (unless admin)
    if (resource.price > 0 && req.user.role !== 'admin') {
      const purchaseCheck = await pool.query('SELECT * FROM purchases WHERE user_id = $1 AND resource_id = $2 AND status = $3', [req.user.id, id, 'success']);
      if (purchaseCheck.rows.length === 0) {
        return res.status(403).json({ error: 'Resource not purchased. Payment required.' });
      }
    }

    if (!resource.file_key) {
      return res.status(404).json({ error: 'File attachment not available for this resource' });
    }

    const command = new GetObjectCommand({
      Bucket: process.env.NODE_ENV === 'production'
        ? process.env.S3_BUCKET_NAME
        : (process.env.S3_BUCKET_NAME || 'elmyar-storage'),
      Key: resource.file_key,
    });

    const downloadUrl = await getSignedUrl(s3Client, command, { expiresIn: 1800 });
    res.json({ downloadUrl, expiresIn: '30 minutes' });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error creating download URL');
  }
});

// ==================== ZARINPAL PAYMENT GATEWAY ====================
app.post('/api/payment/request', authenticateToken, async (req, res) => {
  let purchaseId;
  try {
    const resourceId = Number(req.body?.resourceId);
    if (!Number.isInteger(resourceId) || resourceId < 1) {
      return res.status(400).json({ error: 'Invalid resource id' });
    }

    const resourceResult = await pool.query(
      'SELECT id, price FROM resources WHERE id = $1',
      [resourceId]
    );
    if (resourceResult.rows.length === 0) {
      return res.status(404).json({ error: 'Resource not found' });
    }

    const amount = Number(resourceResult.rows[0].price);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return res.status(400).json({ error: 'This resource does not require payment.' });
    }

    const pendingPurchase = await pool.query(
      `INSERT INTO purchases (user_id, resource_id, amount, status)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [req.user.id, resourceId, amount, 'pending']
    );
    purchaseId = pendingPurchase.rows[0].id;

    const callbackUrl = `${process.env.NODE_ENV === 'production'
      ? process.env.FRONTEND_URL
      : (process.env.FRONTEND_URL || 'http://localhost:5173')}/payment-verify`;

    const isSandbox = process.env.ZARINPAL_SANDBOX === 'true';
    const zarinpalUrl = isSandbox 
      ? 'https://sandbox.zarinpal.com/pg/v4/payment/request.json'
      : 'https://api.zarinpal.com/pg/v4/payment/request.json';

    const response = await axios.post(zarinpalUrl, {
      merchant_id: process.env.NODE_ENV === 'production'
        ? process.env.ZARINPAL_MERCHANT_ID
        : (process.env.ZARINPAL_MERCHANT_ID || '12345678-1234-1234-1234-123456789012'),
      amount: amount,
      callback_url: callbackUrl,
      description: `خرید فایل علمی شماره ${resourceId}`,
      metadata: { email: req.user.email }
    });

    const data = response.data.data;
    if (data && data.code === 100) {
      const authorityUpdate = await pool.query(
        `UPDATE purchases
         SET authority = $1
         WHERE id = $2 AND user_id = $3 AND status = 'pending'
         RETURNING id`,
        [data.authority, purchaseId, req.user.id]
      );
      if (authorityUpdate.rows.length === 0) {
        return res.status(409).json({ error: 'Payment request could not be associated with the purchase.' });
      }

      const paymentUrl = isSandbox
        ? `https://sandbox.zarinpal.com/pg/StartPay/${data.authority}`
        : `https://www.zarinpal.com/pg/StartPay/${data.authority}`;
      return res.json({ paymentUrl, authority: data.authority });
    } else {
      await pool.query(
        `UPDATE purchases SET status = 'failed'
         WHERE id = $1 AND user_id = $2 AND status = 'pending'`,
        [purchaseId, req.user.id]
      );
      return res.status(400).json({ error: 'Zarinpal request failed' });
    }
  } catch (err) {
    if (purchaseId) {
      try {
        await pool.query(
          `UPDATE purchases SET status = 'failed'
           WHERE id = $1 AND user_id = $2 AND status = 'pending' AND authority IS NULL`,
          [purchaseId, req.user.id]
        );
      } catch (updateError) {
        console.error('Error marking failed payment request', updateError);
      }
    }
    return respondWithInternalError(res, err, 'Error requesting payment');
  }
});

app.post('/api/payment/verify', authenticateToken, async (req, res) => {
  try {
    const authority = req.body?.authority;
    if (typeof authority !== 'string' || authority.length === 0 || authority.length > 255) {
      return res.status(400).json({ error: 'Invalid payment authority' });
    }

    const purchaseResult = await pool.query(
      `SELECT id, resource_id, amount
       FROM purchases
       WHERE authority = $1 AND user_id = $2 AND status = 'pending'`,
      [authority, req.user.id]
    );
    if (purchaseResult.rows.length === 0) {
      return res.status(404).json({ error: 'Pending purchase not found' });
    }
    const purchase = purchaseResult.rows[0];
    const amount = Number(purchase.amount);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Invalid purchase amount' });
    }

    const isSandbox = process.env.ZARINPAL_SANDBOX === 'true';
    const verifyUrl = isSandbox
      ? 'https://sandbox.zarinpal.com/pg/v4/payment/verify.json'
      : 'https://api.zarinpal.com/pg/v4/payment/verify.json';

    const response = await axios.post(verifyUrl, {
      merchant_id: process.env.NODE_ENV === 'production'
        ? process.env.ZARINPAL_MERCHANT_ID
        : (process.env.ZARINPAL_MERCHANT_ID || '12345678-1234-1234-1234-123456789012'),
      amount: amount,
      authority: authority
    });

    const data = response.data.data;
    if (data && (data.code === 100 || data.code === 101)) {
      const update = await pool.query(
        `UPDATE purchases
         SET status = 'success', ref_id = $1
         WHERE id = $2 AND authority = $3 AND user_id = $4
           AND resource_id = $5 AND amount = $6 AND status = 'pending'
         RETURNING id`,
        [data.ref_id, purchase.id, authority, req.user.id, purchase.resource_id, amount]
      );
      if (update.rows.length === 0) {
        return res.status(409).json({ error: 'Purchase has already been processed.' });
      }
      return res.json({
        success: true,
        refId: data.ref_id,
        resourceId: purchase.resource_id,
        message: 'Payment verified successfully'
      });
    } else {
      await pool.query(
        `UPDATE purchases SET status = 'failed'
         WHERE id = $1 AND authority = $2 AND user_id = $3
          AND resource_id = $4 AND amount = $5 AND status = 'pending'`,
        [purchase.id, authority, req.user.id, purchase.resource_id, amount]
      );
      return res.status(400).json({ success: false, error: 'Payment verification failed' });
    }
  } catch (err) {
    return respondWithInternalError(res, err, 'Error verifying payment');
  }
});

// ==================== SETTINGS & BRANDING ====================
app.get('/api/settings', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM site_settings');
    const settings = {};
    result.rows.forEach(row => {
      settings[row.key] = row.value;
    });
    res.json({ settings });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error fetching site settings');
  }
});

app.post('/api/settings', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { settings } = req.body;
    for (const [key, value] of Object.entries(settings)) {
      await pool.query(
        'INSERT INTO site_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = $2',
        [key, value]
      );
    }
    res.json({ message: 'Settings updated successfully' });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error updating site settings');
  }
});

// ==================== FORUM / COMMUNITY ====================
app.get('/api/forum', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM forum_posts ORDER BY id DESC');
    res.json({ posts: result.rows });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error fetching forum posts');
  }
});

app.post('/api/forum', authenticateToken, async (req, res) => {
  try {
    const { title, content, category } = req.body;
    const normalizedTitle = typeof title === 'string' ? title.trim() : '';
    const normalizedContent = typeof content === 'string' ? content.trim() : '';
    const normalizedCategory = typeof category === 'string' ? category.trim() : null;
    if (normalizedTitle.length < 3 || normalizedTitle.length > 500) {
      return res.status(400).json({ error: 'عنوان پست باید بین ۳ تا ۵۰۰ نویسه باشد.' });
    }
    if (normalizedContent.length < 10 || normalizedContent.length > 5000) {
      return res.status(400).json({ error: 'متن پست باید بین ۱۰ تا ۵۰۰۰ نویسه باشد.' });
    }
    if (normalizedCategory !== null && normalizedCategory.length > 255) {
      return res.status(400).json({ error: 'دسته‌بندی پست نامعتبر است.' });
    }
    const result = await pool.query(
      'INSERT INTO forum_posts (user_id, user_name, title, content, category) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.user.id, req.user.email, normalizedTitle, normalizedContent, normalizedCategory]
    );
    res.json({ post: result.rows[0], message: 'Post created successfully' });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error creating forum post');
  }
});

// ==================== USER DASHBOARD & TICKETS ====================
app.get('/api/user/dashboard', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const purchases = await pool.query('SELECT p.*, r.title, r.price, r.type FROM purchases p JOIN resources r ON p.resource_id = r.id WHERE p.user_id = $1 ORDER BY p.id DESC', [userId]);
    const submittedResources = await pool.query('SELECT * FROM resources WHERE user_id = $1 ORDER BY id DESC', [userId]);
    const forumPosts = await pool.query('SELECT * FROM forum_posts WHERE user_id = $1 ORDER BY id DESC', [userId]);
    const tickets = await pool.query('SELECT * FROM tickets WHERE user_id = $1 ORDER BY id DESC', [userId]);

    res.json({
      purchases: purchases.rows,
      submittedResources: submittedResources.rows,
      forumPosts: forumPosts.rows,
      tickets: tickets.rows
    });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error loading user dashboard');
  }
});

app.get('/api/tickets', authenticateToken, async (req, res) => {
  try {
    let result;
    if (req.user.role === 'admin') {
      result = await pool.query('SELECT * FROM tickets ORDER BY id DESC');
    } else {
      result = await pool.query('SELECT * FROM tickets WHERE user_id = $1 ORDER BY id DESC', [req.user.id]);
    }
    res.json({ tickets: result.rows });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error fetching tickets');
  }
});

app.post('/api/tickets', authenticateToken, async (req, res) => {
  try {
    const { subject, message } = req.body;
    const normalizedSubject = typeof subject === 'string' ? subject.trim() : '';
    const normalizedMessage = typeof message === 'string' ? message.trim() : '';
    if (normalizedSubject.length < 3 || normalizedSubject.length > 500) {
      return res.status(400).json({ error: 'موضوع تیکت باید بین ۳ تا ۵۰۰ نویسه باشد.' });
    }
    if (normalizedMessage.length < 10 || normalizedMessage.length > 5000) {
      return res.status(400).json({ error: 'متن تیکت باید بین ۱۰ تا ۵۰۰۰ نویسه باشد.' });
    }
    const result = await pool.query(
      'INSERT INTO tickets (user_id, user_name, subject, message, status) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.user.id, req.user.email, normalizedSubject, normalizedMessage, 'open']
    );
    res.json({ ticket: result.rows[0], message: 'Ticket submitted successfully' });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error creating ticket');
  }
});

app.patch('/api/tickets/:id/reply', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_reply } = req.body;
    const result = await pool.query(
      'UPDATE tickets SET admin_reply = $1, status = $2 WHERE id = $3 RETURNING *',
      [admin_reply, 'answered', id]
    );
    res.json({ ticket: result.rows[0], message: 'Ticket replied successfully' });
  } catch (err) {
    return respondWithInternalError(res, err, 'Error replying to ticket');
  }
});

app.post('/api/support/chat', supportChatRateLimiter, async (req, res) => {
  const messages = req.body?.messages;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 10) {
    return res.status(400).json({ error: 'گفتگو باید شامل ۱ تا ۱۰ پیام باشد.' });
  }

  let totalCharacters = 0;
  const validatedMessages = [];
  for (const message of messages) {
    if (!message || !['user', 'assistant'].includes(message.role)
      || typeof message.content !== 'string') {
      return res.status(400).json({ error: 'ساختار پیام گفتگو معتبر نیست.' });
    }

    const content = message.content.trim();
    if (!content || content.length > 2000) {
      return res.status(400).json({ error: 'هر پیام باید بین ۱ تا ۲۰۰۰ نویسه باشد.' });
    }
    totalCharacters += content.length;
    if (totalCharacters > 12000) {
      return res.status(400).json({ error: 'حجم گفتگو بیش از حد مجاز است.' });
    }
    validatedMessages.push({ role: message.role, content });
  }

  if (validatedMessages[validatedMessages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'آخرین پیام گفتگو باید پیام کاربر باشد.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      error: 'دستیار پشتیبان هنوز پیکربندی نشده است. لطفاً از بخش ارسال تیکت کمک بگیرید.'
    });
  }

  try {
    const completionOptions = {
      model: aiModel,
      messages: [
        {
          role: 'system',
          content: `پاسخ‌گویی کوتاه، دقیق و محترمانه به فارسی و فقط در چارچوب راهنمای پلتفرم علم‌یار؛ و راهنمایی کاربر به بخش ارسال تیکت در صورت نیاز به پیگیری انسانی.\n\n${supportKnowledge}`
        },
        ...validatedMessages
      ],
      stream: false,
      ...(isDeepSeekProvider
        ? { thinking: { type: 'enabled' }, reasoning_effort: 'high' }
        : { max_tokens: 500, temperature: 0.3 })
    };
    const completion = await aiClient.chat.completions.create({
      ...completionOptions
    });

    const reply = completion.choices?.[0]?.message?.content;
    if (typeof reply !== 'string' || !reply.trim()) {
      console.error('Support assistant returned an empty response');
      return res.status(502).json({ error: 'دستیار پشتیبان پاسخ مناسبی دریافت نکرد. دوباره تلاش کنید.' });
    }
    return res.json({ reply: reply.trim() });
  } catch (error) {
    console.error('Error generating support response', error);
    if (error.status === 402 || error.code === 'insufficient_balance_error') {
      return res.status(503).json({
        error: 'اعتبار حساب سرویس هوش مصنوعی کافی نیست. لطفاً حساب DeepSeek را شارژ کنید یا سرویس دیگری پیکربندی کنید.'
      });
    }
    if (error.status === 401 || error.status === 403) {
      const provider = isDeepSeekProvider ? 'DeepSeek' : 'Google Gemini';
      const keySetting = isDeepSeekProvider ? 'AI_API_KEY یا DEEPSEEK_API_KEY' : 'AI_API_KEY';
      return res.status(503).json({
        error: `سرویس ${provider} دسترسی درخواست را رد کرد. کلید معتبر ${keySetting} و فعال‌بودن دسترسی API در حساب ارائه‌دهنده را بررسی کنید.`
      });
    }
    if (error.status === 429) {
      return res.status(503).json({
        error: 'محدودیت درخواست سرویس هوش مصنوعی اعمال شده است. کمی بعد دوباره تلاش کنید.'
      });
    }
    return res.status(502).json({
      error: 'دستیار پشتیبان موقتاً در دسترس نیست. لطفاً بعداً تلاش کنید یا تیکت بفرستید.'
    });
  }
});

app.listen(PORT, () => {
  console.log(`Elmyar Commercial Backend Server running on port ${PORT}`);
});
