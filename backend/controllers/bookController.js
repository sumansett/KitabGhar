import fs from 'fs';
import path from 'path';
import Book from '../models/Book.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Progress from '../models/Progress.js';
import Review from '../models/Review.js';
import Payout from '../models/Payout.js';
import Category from '../models/Category.js';
import { buildAuthorSummaries } from '../utils/payouts.js';
import {
  asyncHandler,
  escapeRegex,
  notifyMany,
  userOwnsBook,
  canAccessBook,
  parseChapters,
} from '../utils/helpers.js';
import { removeFile, removeCover } from '../middleware/upload.js';
import { uploadToGridFS, deleteFromGridFS, existsInGridFS, streamFromGridFS } from '../utils/gridfs.js';

const SORTS = {
  newest: { createdAt: -1 },
  popular: { sales: -1, ratingAvg: -1 },
  rating: { ratingAvg: -1, ratingCount: -1 },
  priceAsc: { price: 1 },
  priceDesc: { price: -1 },
};

export const listBooks = asyncHandler(async (req, res) => {
  const { search, category, format, sort = 'newest', free, minPrice, maxPrice } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 12));

  const q = { status: 'approved' };
  if (search) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    q.$or = [{ title: rx }, { author: rx }, { tags: rx }, { category: rx }];
  }
  if (category) q.category = category;
  if (format) q.format = format;
  if (free === 'true') q.price = 0;
  if (minPrice || maxPrice) {
    q.price = {};
    if (minPrice) q.price.$gte = Number(minPrice);
    if (maxPrice) q.price.$lte = Number(maxPrice);
  }

  const [books, total] = await Promise.all([
    Book.find(q)
      .sort(SORTS[sort] || SORTS.newest)
      .skip((page - 1) * limit)
      .limit(limit),
    Book.countDocuments(q),
  ]);
  res.json({ books, total, page, pages: Math.ceil(total / limit) || 1 });
});

export const featuredBooks = asyncHandler(async (_req, res) => {
  let books = await Book.find({ status: 'approved', featured: true }).limit(8);
  if (books.length < 4) books = await Book.find({ status: 'approved' }).sort({ ratingAvg: -1, sales: -1 }).limit(8);
  res.json({ books });
});

const DEFAULT_CATEGORIES = [
  'Fiction', 'Non-fiction', 'Self-Help', 'Technology', 'Science',
  'History', 'Business', 'Cooking', 'Travel', 'Poetry', 'Children', 'Education', 'General',
];

export const categories = asyncHandler(async (_req, res) => {
  const [rows, saved] = await Promise.all([
    Book.aggregate([
      { $match: { status: 'approved' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Category.find().sort({ name: 1 }).lean(),
  ]);

  const seen = new Set();
  const allCategories = [];
  for (const name of [...DEFAULT_CATEGORIES, ...saved.map((c) => c.name), ...rows.map((r) => r._id)]) {
    const clean = String(name || '').trim();
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      allCategories.push(clean);
    }
  }

  res.json({
    categories: rows.map((r) => ({ name: r._id, count: r.count })),
    allCategories,
  });
});

export const recommendations = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).populate('book', 'category');
  const owned = orders.map((o) => o.book?._id).filter(Boolean);
  const cats = [...new Set(orders.map((o) => o.book?.category).filter(Boolean))];

  let books = [];
  if (cats.length) {
    books = await Book.find({ status: 'approved', category: { $in: cats }, _id: { $nin: owned } })
      .sort({ ratingAvg: -1 })
      .limit(8);
  }
  if (books.length < 4) {
    const more = await Book.find({ status: 'approved', _id: { $nin: [...owned, ...books.map((b) => b._id)] } })
      .sort({ ratingAvg: -1, sales: -1 })
      .limit(8 - books.length);
    books = [...books, ...more];
  }
  res.json({ books });
});

export const myBooks = asyncHandler(async (req, res) => {
  const books = await Book.find({ publisher: req.user._id }).sort({ createdAt: -1 });
  res.json({ books });
});

export const myPayouts = asyncHandler(async (req, res) => {
  const [[summary], payouts] = await Promise.all([
    buildAuthorSummaries(req.user._id),
    Payout.find({ author: req.user._id }).sort({ createdAt: -1 }).limit(50),
  ]);
  res.json({ summary: summary || null, payouts });
});

export const getBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).populate('publisher', 'name bio').select('+chapters');
  if (!book) return res.status(404).json({ message: 'Book not found.' });

  const isOwnerOrAdmin =
    req.user && (req.user.role === 'admin' || String(book.publisher?._id) === String(req.user._id));
  if (book.status !== 'approved' && !isOwnerOrAdmin) return res.status(404).json({ message: 'Book not found.' });

  const obj = book.toObject();
  const chapters = obj.chapters || [];
  delete obj.chapters;
  obj.chapterCount = chapters.length;
  obj.hasFile = !!obj.fileName;
  obj.canDownload = !!(obj.fileName || chapters.length);
  obj.downloadExt = obj.fileName ? (path.extname(obj.fileName).slice(1).toUpperCase() || obj.format) : 'TXT';
  // Free preview: first ~900 characters of chapter 1
  obj.preview = chapters[0] ? { title: chapters[0].title, text: chapters[0].text.slice(0, 900) } : null;
  obj.owned = req.user ? await canAccessBook(req.user, book) : false;
  res.json({ book: obj });
});

const bodyToFields = (body) => {
  const f = {};
  ['title', 'author', 'description', 'category', 'language', 'isbn'].forEach((k) => {
    if (typeof body[k] === 'string') f[k] = body[k].trim();
  });
  if (body.price !== undefined && body.price !== '') f.price = Math.max(0, Number(body.price) || 0);
  if (body.pages !== undefined && body.pages !== '') f.pages = Math.max(0, Number(body.pages) || 0);
  if (typeof body.tags === 'string') f.tags = body.tags.split(',').map((t) => t.trim()).filter(Boolean);
  return f;
};

const formatFromFile = (name = '') => {
  const ext = path.extname(name).slice(1).toUpperCase();
  return ext === 'TXT' ? 'TEXT' : ext;
};

export const createBook = asyncHandler(async (req, res) => {
  const fields = bodyToFields(req.body);
  if (!fields.title) return res.status(400).json({ message: 'Title is required.' });
  if (!fields.author) fields.author = req.user.name;

  const cover = req.files?.cover?.[0];
  const file = req.files?.file?.[0];
  let chapters = parseChapters(req.body.textContent);
  if (file && !chapters.length && path.extname(file.originalname).toLowerCase() === '.txt') {
    chapters = parseChapters(fs.readFileSync(file.path, 'utf8'));
  }

  if (!file && !chapters.length) {
    return res.status(400).json({ message: 'Upload a book file (EPUB/PDF/MOBI/TXT) or paste the book text.' });
  }

  const coverData = cover ? fs.readFileSync(cover.path) : undefined;
  const coverType = cover ? cover.mimetype || 'image/png' : '';
  if (cover) removeFile(cover.path);

  let fileId;
  if (file) {
    fileId = await uploadToGridFS(file.path, file.originalname, file.mimetype);
    removeFile(file.path);
  }

  const book = new Book({
    ...fields,
    publisher: req.user._id,
    coverData,
    coverType,
    fileId,
    fileName: file ? file.originalname : '',
    format: file ? formatFromFile(file.originalname) : 'TEXT',
    chapters,
    status: req.user.role === 'admin' ? 'approved' : 'pending',
  });
  if (coverData) book.coverUrl = `/api/books/${book._id}/cover`;
  await book.save();

  if (book.status === 'pending') {
    const admins = await User.find({ role: 'admin' }).select('_id');
    notifyMany(admins.map((a) => a._id), 'New book awaiting review', `"${book.title}" by ${book.author}`, 'info');
  }
  const obj = book.toObject();
  delete obj.coverData;
  delete obj.coverType;
  delete obj.fileId;
  res.status(201).json({ book: obj });
});

export const updateBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).select('+filePath +fileId');
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  if (req.user.role !== 'admin' && String(book.publisher) !== String(req.user._id)) {
    return res.status(403).json({ message: 'You can only edit your own books.' });
  }

  Object.assign(book, bodyToFields(req.body));
  const cover = req.files?.cover?.[0];
  const file = req.files?.file?.[0];
  if (cover) {
    removeCover(book.coverUrl);
    book.coverData = fs.readFileSync(cover.path);
    book.coverType = cover.mimetype || 'image/png';
    book.coverUrl = `/api/books/${book._id}/cover`;
    removeFile(cover.path);
  }
  if (file) {
    removeFile(book.filePath);
    await deleteFromGridFS(book.fileId);
    if (!req.body.textContent?.trim() && path.extname(file.originalname).toLowerCase() === '.txt') {
      book.chapters = parseChapters(fs.readFileSync(file.path, 'utf8'));
    }
    book.fileId = await uploadToGridFS(file.path, file.originalname, file.mimetype);
    book.filePath = undefined;
    book.fileName = file.originalname;
    book.format = formatFromFile(file.originalname);
    removeFile(file.path);
  }
  if (typeof req.body.textContent === 'string' && req.body.textContent.trim()) {
    book.chapters = parseChapters(req.body.textContent);
    if (!file && !book.fileName) book.format = 'TEXT';
  }
  await book.save();
  const obj = book.toObject();
  delete obj.coverData;
  delete obj.coverType;
  delete obj.fileId;
  res.json({ book: obj });
});

export const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).select('+filePath +fileId');
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  if (req.user.role !== 'admin' && String(book.publisher) !== String(req.user._id)) {
    return res.status(403).json({ message: 'You can only delete your own books.' });
  }
  removeFile(book.filePath);
  await deleteFromGridFS(book.fileId);
  removeCover(book.coverUrl);
  await Promise.all([
    Book.deleteOne({ _id: book._id }),
    Review.deleteMany({ book: book._id }),
    Progress.deleteMany({ book: book._id }),
  ]);
  res.json({ message: 'Book deleted.' });
});

export const getBookCover = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).select('+coverData +coverType');
  if (!book || !book.coverData) return res.status(404).json({ message: 'Cover not found.' });
  res.setHeader('Content-Type', book.coverType || 'image/png');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(book.coverData);
});

// Reader payload (text chapters + saved progress)
export const readBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).select('+chapters +filePath +fileId');
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  if (!(await canAccessBook(req.user, book))) {
    return res.status(403).json({ message: 'Buy this book to read the full text.' });
  }
  const fileAvailable = Boolean(
    (book.fileId && (await existsInGridFS(book.fileId))) ||
    (book.filePath && fs.existsSync(book.filePath))
  );
  const progress = await Progress.findOne({ user: req.user._id, book: book._id });
  res.json({
    book: {
      _id: book._id,
      title: book.title,
      author: book.author,
      format: book.format,
      hasFile: fileAvailable,
      fileMissing: Boolean(book.fileName && !fileAvailable),
      fileName: book.fileName,
      canDownload: Boolean(fileAvailable || (book.chapters && book.chapters.length)),
      downloadExt: book.fileName ? (path.extname(book.fileName).slice(1).toUpperCase() || book.format) : 'TXT',
    },
    chapters: book.chapters || [],
    progress: progress || { percent: 0, position: 0, bookmarks: [], notes: [] },
  });
});

// Protected file download (files are NOT publicly served)
export const downloadBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).select('+filePath +fileId +chapters');
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  if (!(await canAccessBook(req.user, book))) {
    return res.status(403).json({ message: 'Buy this book to download it.' });
  }
  if (book.fileId) {
    const filename = book.fileName || `${book.title || 'book'}.${(book.format || 'pdf').toLowerCase()}`;
    const disposition = req.query.inline === '1' ? 'inline' : 'attachment';
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename.replace(/"/g, '')}"`);
    if (book.format === 'PDF') res.setHeader('Content-Type', 'application/pdf');
    return streamFromGridFS(book.fileId, res);
  }
  if (book.filePath && fs.existsSync(book.filePath)) {
    return res.download(book.filePath, book.fileName || path.basename(book.filePath));
  }
  if (book.chapters?.length) {
    const safeName = (book.title || 'book').replace(/[^a-z0-9-_]+/gi, '_').replace(/^_+|_+$/g, '') || 'book';
    const content = [
      book.title,
      `by ${book.author}`,
      '',
      ...book.chapters.map((c) => `## ${c.title}\n\n${c.text}`),
    ].join('\n\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.txt"`);
    return res.send(content);
  }
  return res.status(404).json({ message: 'No downloadable content for this book.' });
});

export { userOwnsBook };
