import express from 'express';
import bcrypt from 'bcrypt';
import Visitor from '../models/Visitor.js';
import User from '../models/User.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.use(verifyToken);

// GET /metrics  (admin/guard/resident)
router.get('/metrics', requireRole('admin', 'guard', 'resident'), async (_req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const totalVisitorsToday = await Visitor.countDocuments({ createdAt: { $gte: startOfDay, $lte: endOfDay } });
    const visitorsInside = await Visitor.countDocuments({ status: 'inside' });
    const approvalsPending = await Visitor.countDocuments({ status: 'pending' });
    const exitsPending = visitorsInside;

    return res.json({ totalVisitorsToday, visitorsInside, approvalsPending, exitsPending });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /guards  List all guards (admin only)
router.get('/guards', requireRole('admin'), async (_req, res) => {
  try {
    const guards = await User.find({ role: 'guard' }).select('username email createdAt').lean();
    return res.json(guards);
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /guards  Create new guard (admin only)
router.post('/guards', requireRole('admin'), async (req, res) => {
  try {
    const { username, password, email } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    const exists = await User.findOne({ username });
    if (exists) return res.status(400).json({ error: 'Username already exists' });
    const passwordHash = await bcrypt.hash(password, 10);
    const guard = await User.create({ username, email, role: 'guard', passwordHash });
    return res.json({ id: guard._id, username: guard.username, email: guard.email });
  } catch (e) {
    console.error('Error creating guard:', e);
    if (e.code === 11000) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    return res.status(500).json({ error: e.message || 'Server error' });
  }
});

// DELETE /guards/:id  Remove guard (admin only)
router.delete('/guards/:id', requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const guard = await User.findById(id);
    if (!guard || guard.role !== 'guard') {
      return res.status(404).json({ error: 'Guard not found' });
    }
    await User.findByIdAndDelete(id);
    return res.json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /residents  List all residents (admin only)
router.get('/residents', requireRole('admin'), async (_req, res) => {
  try {
    const residents = await User.find({ role: 'resident' }).select('username email flatNo mobile createdAt').lean();
    return res.json(residents);
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /residents  Create new resident (admin only)
router.post('/residents', requireRole('admin'), async (req, res) => {
  try {
    const { username, password, email, flatNo, mobile } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    if (!flatNo) {
      return res.status(400).json({ error: 'Flat No is required for residents' });
    }
    const exists = await User.findOne({ username });
    if (exists) return res.status(400).json({ error: 'Username already exists' });
    // Check if flatNo is already assigned to another resident
    const flatExists = await User.findOne({ flatNo, role: 'resident' });
    if (flatExists) return res.status(400).json({ error: 'Flat No already assigned to another resident' });
    const passwordHash = await bcrypt.hash(password, 10);
    const resident = await User.create({ username, email, role: 'resident', passwordHash, flatNo, mobile });
    return res.json({ id: resident._id, username: resident.username, email: resident.email, flatNo: resident.flatNo, mobile: resident.mobile });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /residents/:id  Remove resident (admin only)
router.delete('/residents/:id', requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const resident = await User.findById(id);
    if (!resident || resident.role !== 'resident') {
      return res.status(404).json({ error: 'Resident not found' });
    }
    await User.findByIdAndDelete(id);
    return res.json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
