import express from 'express';
import multer from 'multer';
import path from 'path';
import bcrypt from 'bcrypt';
import { requireRole, verifyToken } from '../middleware/auth.js';
import Visitor from '../models/Visitor.js';
import Approval from '../models/Approval.js';
import Log from '../models/Log.js';
import User from '../models/User.js';
import Pin from '../models/Pin.js';

const router = express.Router();

// Ensure authenticated for all routes in this router (redundant if applied in app.js)
router.use(verifyToken);

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    cb(null, path.join(process.cwd(), 'server', 'uploads'));
  },
  filename: function (_req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Invalid file type'));
    }
    cb(null, true);
  }
});

// POST /  Add visitor (guard/admin)
router.post('/', requireRole('guard', 'admin'), upload.single('photo'), async (req, res) => {
  try {
    const { name, phone, flatNo, purpose, residentName, pinCode } = req.body;
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
    
    // Find resident by flatNo (primary) or residentName (secondary)
    let resident = null;
    if (flatNo) {
      resident = await User.findOne({ flatNo, role: 'resident' });
    }
    if (!resident && residentName) {
      resident = await User.findOne({ username: residentName, role: 'resident' });
    }
    
    // If PIN is provided, verify it and auto-approve
    let status = 'pending';
    if (pinCode && resident) {
      // Find all active PINs for this resident
      const pins = await Pin.find({ 
        residentId: resident._id,
        isActive: true
      });
      
      // If visitor name is provided, try to match it
      let matchingPins = pins;
      if (name) {
        matchingPins = pins.filter(p => 
          p.visitorName.toLowerCase().includes(name.toLowerCase()) ||
          name.toLowerCase().includes(p.visitorName.toLowerCase())
        );
        // If no match by name, use all PINs
        if (matchingPins.length === 0) matchingPins = pins;
      }
      
      // Check date window and verify code
      const now = new Date();
      let validPin = null;
      for (const pin of matchingPins) {
        if (pin.validFrom && now < new Date(pin.validFrom)) continue;
        if (pin.validTo && now > new Date(pin.validTo)) continue;
        if (pin.expiresAt && now > new Date(pin.expiresAt)) continue;
        if (pin.used) continue;
        
        const ok = await bcrypt.compare(pinCode.toString(), pin.codeHash);
        if (ok) {
          validPin = pin;
          break;
        }
      }
      
      if (validPin) {
        status = 'approved';
        // Mark as used if it's a one-time PIN (has expiresAt)
        if (validPin.expiresAt) {
          validPin.used = true;
          await validPin.save();
        }
      } else {
        return res.status(400).json({ error: 'Invalid or expired PIN code' });
      }
    }
    
    const doc = await Visitor.create({ 
      name, 
      phone, 
      flatNo, 
      purpose, 
      photoUrl, 
      status,
      residentId: resident ? resident._id : null,
      createdBy: req.user ? (req.user.id || req.user._id) : null
    });
    return res.json(doc);
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /  List visitors with pagination (admin/guard/resident)
router.get('/', requireRole('admin', 'guard', 'resident'), async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
    const { status, flatNo, q } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (flatNo) filter.flatNo = flatNo;
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } }
      ];
    }
    const count = await Visitor.countDocuments(filter);
    const pages = Math.max(Math.ceil(count / limit), 1);
    const results = await Visitor.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    return res.json({ results, count, page, pages });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /:id/approve  (resident/admin)
router.post('/:id/approve', requireRole('resident', 'admin'), async (req, res) => {
  try {
    const residentId = (req.user && (req.user.id || req.user._id)) || null;
    const v = await Visitor.findByIdAndUpdate(
      req.params.id,
      { status: 'approved' },
      { new: true }
    );
    if (!v) return res.status(404).json({ error: 'Not found' });
    await Approval.create({ visitorId: v._id, residentId, decision: 'approved', time: new Date() });
    return res.json(v);
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /:id/deny  (resident/admin)
router.post('/:id/deny', requireRole('resident', 'admin'), async (req, res) => {
  try {
    const residentId = (req.user && (req.user.id || req.user._id)) || null;
    const v = await Visitor.findByIdAndUpdate(
      req.params.id,
      { status: 'denied' },
      { new: true }
    );
    if (!v) return res.status(404).json({ error: 'Not found' });
    await Approval.create({ visitorId: v._id, residentId, decision: 'denied', time: new Date() });
    return res.json(v);
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /:id/exit  (guard/admin)
router.post('/:id/exit', requireRole('guard', 'admin'), async (req, res) => {
  try {
    const v = await Visitor.findById(req.params.id);
    if (!v) return res.status(404).json({ error: 'Not found' });
    v.status = 'exited';
    await v.save();
    await Log.findOneAndUpdate(
      { visitId: v._id, exitTime: { $exists: false } },
      { $setOnInsert: { entryTime: undefined }, $set: { exitTime: new Date() } },
      { new: true, upsert: true }
    );
    return res.json(v);
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
