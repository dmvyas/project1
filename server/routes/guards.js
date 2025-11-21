import express from 'express';
import { requireRole, verifyToken } from '../middleware/auth.js';
import Visitor from '../models/Visitor.js';
import Log from '../models/Log.js';

const router = express.Router();

router.use(verifyToken);

// POST /checkin (guard/admin)
router.post('/checkin', requireRole('guard', 'admin'), async (req, res) => {
  try {
    const { visitorId } = req.body;
    if (!visitorId) return res.status(400).json({ error: 'visitorId required' });
    const v = await Visitor.findById(visitorId);
    if (!v) return res.status(404).json({ error: 'Not found' });
    if (v.status !== 'approved') return res.status(400).json({ error: 'Not approved' });
    v.status = 'inside';
    await v.save();
    await Log.findOneAndUpdate(
      { visitId: v._id, entryTime: { $exists: false } },
      { $set: { entryTime: new Date() } },
      { new: true, upsert: true }
    );
    return res.json(v);
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /exit (guard/admin)
router.post('/exit', requireRole('guard', 'admin'), async (req, res) => {
  try {
    const { visitorId } = req.body;
    if (!visitorId) return res.status(400).json({ error: 'visitorId required' });
    const v = await Visitor.findById(visitorId);
    if (!v) return res.status(404).json({ error: 'Not found' });
    v.status = 'exited';
    await v.save();
    await Log.findOneAndUpdate(
      { visitId: v._id, exitTime: { $exists: false } },
      { $set: { exitTime: new Date() } },
      { new: true, upsert: true }
    );
    return res.json(v);
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
