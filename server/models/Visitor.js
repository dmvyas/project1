import mongoose from 'mongoose';

const VisitorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true },
  flatNo: { type: String, required: true },
  purpose: { type: String },
  photoUrl: { type: String },
  status: { type: String, enum: ['pending', 'approved', 'denied', 'inside', 'exited'], default: 'pending' },
  residentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export default mongoose.model('Visitor', VisitorSchema);

