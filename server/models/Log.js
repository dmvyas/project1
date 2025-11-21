import mongoose from 'mongoose';

const LogSchema = new mongoose.Schema({
  visitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Visitor', required: true },
  entryTime: { type: Date },
  exitTime: { type: Date },
}, { timestamps: true });

export default mongoose.model('Log', LogSchema);

