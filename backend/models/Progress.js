import mongoose from 'mongoose';

const progressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
    percent: { type: Number, default: 0, min: 0, max: 100 },
    position: { type: Number, default: 0 }, // chapter index
    bookmarks: [{ chapter: Number, label: String, createdAt: { type: Date, default: Date.now } }],
    notes: [{ chapter: Number, text: String, createdAt: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

progressSchema.index({ user: 1, book: 1 }, { unique: true });

export default mongoose.model('Progress', progressSchema);
