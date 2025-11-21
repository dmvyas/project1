import mongoose from 'mongoose';

const ApprovalSchema = new mongoose.Schema({
  visitorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Visitor', required: true },
  residentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  decision: { type: String, enum: ['approved', 'denied'], required: true },
  time: { type: Date, default: Date.now },
}, { timestamps: true });

export default mongoose.model('Approval', ApprovalSchema);

