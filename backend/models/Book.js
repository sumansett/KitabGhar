import mongoose from 'mongoose';

const chapterSchema = new mongoose.Schema(
  { title: { type: String, default: 'Chapter' }, text: { type: String, default: '' } },
  { _id: false }
);

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    author: { type: String, required: true, trim: true, maxlength: 100 },
    publisher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    description: { type: String, default: '', maxlength: 4000 },
    category: { type: String, default: 'General', trim: true },
    tags: [{ type: String, trim: true }],
    language: { type: String, default: 'English' },
    isbn: { type: String, default: '' },
    pages: { type: Number, default: 0 },
    format: { type: String, enum: ['EPUB', 'PDF', 'MOBI', 'TEXT'], default: 'TEXT' },
    price: { type: Number, default: 0, min: 0 },
    coverUrl: { type: String, default: '' },
    coverData: { type: Buffer, select: false },
    coverType: { type: String, default: '', select: false },
    // Private - never sent in public responses (select:false)
    filePath: { type: String, select: false },
    fileId: { type: mongoose.Schema.Types.ObjectId, select: false },
    fileName: { type: String, default: '' },
    chapters: { type: [chapterSchema], select: false, default: [] },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    featured: { type: Boolean, default: false },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    sales: { type: Number, default: 0 },
  },
  { timestamps: true }
);

bookSchema.index({ status: 1, createdAt: -1 });
bookSchema.index({ category: 1 });

export default mongoose.model('Book', bookSchema);
