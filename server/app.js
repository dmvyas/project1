import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import visitorRoutes from './routes/visitors.js';
import residentRoutes from './routes/residents.js';
import guardRoutes from './routes/guards.js';
import adminRoutes from './routes/admin.js';
import reportRoutes from './routes/reports.js';
import { verifyToken } from './middleware/auth.js';

dotenv.config();

const app = express();
// CORS: allow local dev origins only
app.use(cors({ origin: [/^http:\/\/localhost:3\d{3}$/,/^http:\/\/localhost:51\d{2}$/] }));
app.use(express.json({ limit: '10mb' }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Public routes with rate limiting for auth endpoints
const authLimiter = rateLimit({ windowMs: 5 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false });
app.use('/api/auth', authLimiter, authRoutes);

// Protected routes
app.use('/api/visitors', verifyToken, visitorRoutes);
app.use('/api/residents', verifyToken, residentRoutes);
app.use('/api/guards', verifyToken, guardRoutes);
app.use('/api/admin', verifyToken, adminRoutes);
app.use('/api/admin', reportRoutes);

const PORT = process.env.PORT || 5000;

connectDB(process.env.MONGO_URI)
  .then(() => {
    // Seed default admin if none exists
    (async () => {
      const bcrypt = (await import('bcrypt')).default;
      const User = (await import('./models/User.js')).default;
      const exists = await User.findOne({ role: 'admin' });
      if (!exists) {
        await User.create({ username: 'admin', passwordHash: await bcrypt.hash('admin123', 10), role: 'admin' });
        console.log('Seeded default admin: admin / admin123');
      }
    })();
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to connect DB', err);
    process.exit(1);
  });
