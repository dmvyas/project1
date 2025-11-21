import mongoose from 'mongoose';

const PinSchema = new mongoose.Schema({
  residentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  visitorName: { type: String, required: true, trim: true }, // e.g., "Milk Man", "Maid", "Newspaper Boy"
  code: { type: String, required: true }, // Store plain 4-digit code for display (will be hashed in route)
  codeHash: { type: String, required: true },
  validFrom: { type: Date },
  validTo: { type: Date },
  isActive: { type: Boolean, default: true },
  expiresAt: { type: Date }, // For one-time use PINs
  used: { type: Boolean, default: false }, // For one-time use tracking
}, { timestamps: true });

// Compound index to allow multiple PINs per resident but unique visitorName per resident
PinSchema.index({ residentId: 1, visitorName: 1 }, { unique: true });

export default mongoose.model('Pin', PinSchema);

