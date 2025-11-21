import express from 'express';
import bcrypt from 'bcrypt';
import { verifyToken, requireRole } from '../middleware/auth.js';
import User from '../models/User.js';
import Pin from '../models/Pin.js';

const router = express.Router();

// ensure authenticated
router.use(verifyToken);

// GET /  list residents (admin)
router.get('/', requireRole('admin'), async (_req, res) => {
  try {
    const residents = await User.find({ role: 'resident' })
      .select('username email createdAt')
      .lean();
    return res.json(residents);
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /pins  list all PINs for current resident (resident/admin)
router.get('/pins', requireRole('resident', 'admin'), async (req, res) => {
  try {
    const targetResidentId = req.query.residentId || (req.user && (req.user.id || req.user._id));
    if (!targetResidentId) return res.status(400).json({ error: 'residentId required' });
    const pins = await Pin.find({ residentId: targetResidentId, isActive: true })
      .select('visitorName code validFrom validTo expiresAt used createdAt')
      .sort({ createdAt: -1 })
      .lean();
    return res.json(pins);
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /pins/lookup/:code  lookup PIN details by code (guard/admin) - using direct code comparison
router.get('/pins/lookup/:code', requireRole('guard', 'admin'), async (req, res) => {
  try {
    const { code } = req.params;
    console.log('PIN lookup request received:', code);
    if (!code || code.length !== 4 || !/^\d{4}$/.test(code)) {
      return res.status(400).json({ error: 'Invalid PIN code. Must be 4 digits.' });
    }
    
    const now = new Date();
    
    // Find PIN by direct code match (plain text comparison)
    const pin = await Pin.findOne({ 
      isActive: true,
      code: code, // Direct string match
      used: { $ne: true }
    })
      .populate('residentId', 'username flatNo mobile')
      .lean();
    
    if (!pin) {
      return res.status(404).json({ error: 'PIN not found' });
    }
    
    // Check validity dates
    if (pin.expiresAt && new Date(pin.expiresAt) < now) {
      return res.status(404).json({ error: 'PIN has expired' });
    }
    if (pin.validFrom && new Date(pin.validFrom) > now) {
      return res.status(404).json({ error: 'PIN is not yet valid' });
    }
    if (pin.validTo && new Date(pin.validTo) < now) {
      return res.status(404).json({ error: 'PIN validity period has ended' });
    }
    
    // Return formatted PIN details
    const result = {
      _id: pin._id,
      visitorName: pin.visitorName,
      code: pin.code,
      validFrom: pin.validFrom,
      validTo: pin.validTo,
      expiresAt: pin.expiresAt,
      residentName: pin.residentId?.username || 'Unknown',
      flatNo: pin.residentId?.flatNo || 'N/A',
      mobile: pin.residentId?.mobile || 'N/A'
    };
    console.log('PIN lookup successful:', result);
    return res.json(result);
  } catch (e) {
    console.error('Error looking up PIN:', e);
    return res.status(500).json({ error: e.message || 'Server error' });
  }
});

// POST /pin  create/update PIN for a specific visitor (resident/admin)
router.post('/pin', requireRole('resident', 'admin'), async (req, res) => {
  try {
    const { code, visitorName, validFrom, validTo, residentId } = req.body;
    if (!code) return res.status(400).json({ error: 'PIN code required' });
    if (!visitorName) return res.status(400).json({ error: 'Visitor name is required (e.g., Milk Man, Maid)' });
    if (code.toString().length !== 4 || !/^\d{4}$/.test(code.toString())) {
      return res.status(400).json({ error: 'PIN must be exactly 4 digits' });
    }
    const targetResidentId = residentId || (req.user && (req.user.id || req.user._id));
    if (!targetResidentId) return res.status(400).json({ error: 'residentId required' });
    const codeHash = await bcrypt.hash(code.toString(), 10);
    const pin = await Pin.findOneAndUpdate(
      { residentId: targetResidentId, visitorName },
      { code: code.toString(), codeHash, validFrom, validTo, isActive: true, used: false },
      { new: true, upsert: true }
    );
    return res.json({ ok: true, pin: { id: pin._id, visitorName: pin.visitorName, code: pin.code } });
  } catch (e) {
    if (e.code === 11000) {
      return res.status(400).json({ error: 'A PIN already exists for this visitor name' });
    }
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /pin/:id  delete a PIN (resident/admin)
router.delete('/pin/:id', requireRole('resident', 'admin'), async (req, res) => {
  try {
    const targetResidentId = req.user && (req.user.id || req.user._id);
    if (!targetResidentId) return res.status(400).json({ error: 'Not authorized' });
    const pin = await Pin.findOne({ _id: req.params.id, residentId: targetResidentId });
    if (!pin) return res.status(404).json({ error: 'PIN not found' });
    await Pin.findByIdAndDelete(req.params.id);
    return res.json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /verify-pin  validate PIN with visitor name (guard/admin)
router.post('/verify-pin', requireRole('guard', 'admin'), async (req, res) => {
  try {
    const { residentId, code, visitorName } = req.body;
    if (!residentId || !code) return res.status(400).json({ valid: false, error: 'residentId and code required' });
    const pins = await Pin.find({ residentId, isActive: true });
    if (pins.length === 0) return res.json({ valid: false, error: 'No PINs found for this resident' });
    
    // If visitorName is provided, match it
    let matchingPins = pins;
    if (visitorName) {
      matchingPins = pins.filter(p => 
        p.visitorName.toLowerCase().includes(visitorName.toLowerCase()) ||
        visitorName.toLowerCase().includes(p.visitorName.toLowerCase())
      );
    }
    
    // Check date window and verify code
    const now = new Date();
    for (const pin of matchingPins) {
      if (pin.validFrom && now < new Date(pin.validFrom)) continue;
      if (pin.validTo && now > new Date(pin.validTo)) continue;
      if (pin.expiresAt && now > new Date(pin.expiresAt)) continue;
      if (pin.used) continue;
      
      const ok = await bcrypt.compare(code.toString(), pin.codeHash);
      if (ok) {
        return res.json({ valid: true, visitorName: pin.visitorName, pinId: pin._id });
      }
    }
    return res.json({ valid: false, error: 'Invalid PIN or expired' });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
