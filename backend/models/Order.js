import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['paid', 'refunded'], default: 'paid' },
    paymentMethod: { type: String, default: 'simulated' },
    invoiceNo: { type: String, required: true },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, book: 1 }, { unique: true });

export default mongoose.model('Order', orderSchema);
