const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const axios = require('axios');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// PostgreSQL Pool Connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres:password@localhost:5432/elmyar_db',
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
  region: process.env.S3_REGION || 'us-east-1',
  endpoint: process.env.S3_ENDPOINT || 'https://s3.ir-thr-at1.arvanstorage.ir',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || 'mock_access_key',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || 'mock_secret_key',
  },
  forcePathStyle: true,
});

const upload = multer({ storage: multer.memoryStorage() });

// Middleware: Authenticate JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, process.env.JWT_SECRET || 'super_secret_jwt_key_elmyar_2025_secure', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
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
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
      [name, email, hashedPassword, 'user']
    );
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) return res.status(400).json({ error: 'User not found' });

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid password' });

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== RESOURCES & UPLOAD ROUTES ====================
app.get('/api/resources', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM resources ORDER BY id DESC');
    res.json({ resources: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/resources', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    const { title, author, type, year, category, price, pages, abstract } = req.body;
    let fileKey = null;

    if (req.file) {
      fileKey = `resources/${Date.now()}-${req.file.originalname}`;
      const uploadParams = {
        Bucket: process.env.S3_BUCKET_NAME || 'elmyar-storage',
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
    res.status(500).json({ error: err.message });
  }
});

// Admin: Approve / Reject Resource
app.patch('/api/resources/:id/status', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'approved', 'rejected'
    const result = await pool.query('UPDATE resources SET status = $1 WHERE id = $2 RETURNING *', [status, id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Resource not found' });
    res.json({ resource: result.rows[0], message: 'Resource status updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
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
      Bucket: process.env.S3_BUCKET_NAME || 'elmyar-storage',
      Key: resource.file_key,
    });

    const downloadUrl = await getSignedUrl(s3Client, command, { expiresIn: 1800 });
    res.json({ downloadUrl, expiresIn: '30 minutes' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== ZARINPAL PAYMENT GATEWAY ====================
app.post('/api/payment/request', authenticateToken, async (req, res) => {
  try {
    const { resourceId, amount } = req.body;
    const callbackUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/payment-verify`;

    const isSandbox = process.env.ZARINPAL_SANDBOX === 'true';
    const zarinpalUrl = isSandbox 
      ? 'https://sandbox.zarinpal.com/pg/v4/payment/request.json'
      : 'https://api.zarinpal.com/pg/v4/payment/request.json';

    const response = await axios.post(zarinpalUrl, {
      merchant_id: process.env.ZARINPAL_MERCHANT_ID || '12345678-1234-1234-1234-123456789012',
      amount: amount,
      callback_url: callbackUrl,
      description: `خرید فایل علمی شماره ${resourceId}`,
      metadata: { email: req.user.email }
    });

    const data = response.data.data;
    if (data && data.code === 100) {
      await pool.query(
        'INSERT INTO purchases (user_id, resource_id, amount, authority, status) VALUES ($1, $2, $3, $4, $5)',
        [req.user.id, resourceId, amount, data.authority, 'pending']
      );
      const paymentUrl = isSandbox
        ? `https://sandbox.zarinpal.com/pg/StartPay/${data.authority}`
        : `https://www.zarinpal.com/pg/StartPay/${data.authority}`;
      res.json({ paymentUrl, authority: data.authority });
    } else {
      res.status(400).json({ error: 'Zarinpal request failed', details: response.data });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/payment/verify', authenticateToken, async (req, res) => {
  try {
    const { authority, amount, resourceId } = req.body;
    const isSandbox = process.env.ZARINPAL_SANDBOX === 'true';
    const verifyUrl = isSandbox
      ? 'https://sandbox.zarinpal.com/pg/v4/payment/verify.json'
      : 'https://api.zarinpal.com/pg/v4/payment/verify.json';

    const response = await axios.post(verifyUrl, {
      merchant_id: process.env.ZARINPAL_MERCHANT_ID || '12345678-1234-1234-1234-123456789012',
      amount: amount,
      authority: authority
    });

    const data = response.data.data;
    if (data && (data.code === 100 || data.code === 101)) {
      await pool.query(
        'UPDATE purchases SET status = $1, ref_id = $2 WHERE authority = $3',
        ['success', data.ref_id, authority]
      );
      res.json({ success: true, refId: data.ref_id, message: 'Payment verified successfully' });
    } else {
      await pool.query('UPDATE purchases SET status = $1 WHERE authority = $2', ['failed', authority]);
      res.status(400).json({ success: false, error: 'Payment verification failed' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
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
    res.status(500).json({ error: err.message });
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
    res.status(500).json({ error: err.message });
  }
});

// ==================== FORUM / COMMUNITY ====================
app.get('/api/forum', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM forum_posts ORDER BY id DESC');
    res.json({ posts: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/forum', authenticateToken, async (req, res) => {
  try {
    const { title, content, category } = req.body;
    const result = await pool.query(
      'INSERT INTO forum_posts (user_id, user_name, title, content, category) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.user.id, req.user.email, title, content, category]
    );
    res.json({ post: result.rows[0], message: 'Post created successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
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
    res.status(500).json({ error: err.message });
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
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/tickets', authenticateToken, async (req, res) => {
  try {
    const { subject, message } = req.body;
    const result = await pool.query(
      'INSERT INTO tickets (user_id, user_name, subject, message, status) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.user.id, req.user.email, subject, message, 'open']
    );
    res.json({ ticket: result.rows[0], message: 'Ticket submitted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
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
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Elmyar Commercial Backend Server running on port ${PORT}`);
});
