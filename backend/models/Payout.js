import mongoose from 'mongoose';

const payoutSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 1 },
    grossSales: { type: Number, default: 0, min: 0 },
    sharePercent: { type: Number, default: 70, min: 1, max: 100 },
    method: { type: String, enum: ['bank_transfer', 'upi', 'manual'], default: 'bank_transfer' },
    reference: { type: String, trim: true, maxlength: 100, default: '' },
    note: { type: String, trim: true, maxlength: 300, default: '' },
    status: { type: String, enum: ['paid'], default: 'paid' },
  },
  { timestamps: true }
);

export default mongoose.model('Payout', payoutSchema);
