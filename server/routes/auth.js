import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const router = express.Router();

const capitalize = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

const issueToken = (payload) => {
  const access = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
  return { access, refresh: access };
};

router.post('/register', async (req, res) => {
  try {
    const { username, password, role, email } = req.body;
    if (!username || !password || !role) {
      return res.status(400).json({ error: 'Username, password and role are required' });
    }
    const allowedRoles = ['admin', 'guard', 'resident'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    const exists = await User.findOne({ username });
    if (exists) return res.status(400).json({ error: 'Username already exists' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, role, passwordHash });
    const token = issueToken({ id: user._id, role: user.role });
    return res.json({ id: user._id, username: user.username, user_type: capitalize(user.role), image: null, token });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    const user = await User.findOne({ username });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const token = issueToken({ id: user._id, role: user.role });
    const response = { 
      id: user._id, 
      username: user.username, 
      user_type: capitalize(user.role), 
      image: user.image || null, 
      token 
    };
    // Include flatNo and mobile for residents
    if (user.role === 'resident') {
      response.flatNo = user.flatNo || null;
      response.mobile = user.mobile || null;
    }
    return res.json(response);
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

router.post('/validate', (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    let token = null;
    if (authHeader.startsWith('Bearer ')) token = authHeader.slice(7);
    if (!token && req.body && req.body.token) token = req.body.token;
    if (!token) return res.status(400).json({ error: 'Token required' });
    jwt.verify(token, process.env.JWT_SECRET);
    return res.json({ ok: true });
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
});

export default router;
