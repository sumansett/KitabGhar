import Book from '../models/Book.js';
import Order from '../models/Order.js';
import Progress from '../models/Progress.js';
import { asyncHandler, canAccessBook } from '../utils/helpers.js';

// LIBRARY: owned books, reading progress, bookmarks and notes

export const myLibrary = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id, status: 'paid' }).populate('book').sort({ createdAt: -1 });
  const progress = await Progress.find({ user: req.user._id });
  const pMap = Object.fromEntries(progress.map((p) => [String(p.book), p]));
  const items = orders
    .filter((o) => o.book)
    .map((o) => ({
      book: o.book,
      percent: pMap[String(o.book._id)]?.percent || 0,
      purchasedAt: o.createdAt,
      updatedAt: pMap[String(o.book._id)]?.updatedAt || o.createdAt,
    }));
  res.json({ items });
});

const requireAccess = async (req, res) => {
  const book = await Book.findById(req.params.bookId);
  if (!book) {
    res.status(404).json({ message: 'Book not found.' });
    return null;
  }
  if (!(await canAccessBook(req.user, book))) {
    res.status(403).json({ message: 'You do not own this book.' });
    return null;
  }
  return book;
};

const getProgress = (userId, bookId) =>
  Progress.findOneAndUpdate({ user: userId, book: bookId }, {}, { upsert: true, new: true, setDefaultsOnInsert: true });

export const saveProgress = asyncHandler(async (req, res) => {
  if (!(await requireAccess(req, res))) return;
  const percent = Math.min(100, Math.max(0, Number(req.body.percent) || 0));
  const position = Math.max(0, Number(req.body.position) || 0);
  const p = await Progress.findOneAndUpdate(
    { user: req.user._id, book: req.params.bookId },
    { percent, position },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json({ progress: p });
});

export const addBookmark = asyncHandler(async (req, res) => {
  if (!(await requireAccess(req, res))) return;
  const p = await getProgress(req.user._id, req.params.bookId);
  p.bookmarks.push({ chapter: Number(req.body.chapter) || 0, label: (req.body.label || 'Bookmark').slice(0, 120) });
  await p.save();
  res.status(201).json({ progress: p });
});

export const removeBookmark = asyncHandler(async (req, res) => {
  const p = await Progress.findOne({ user: req.user._id, book: req.params.bookId });
  if (p) {
    p.bookmarks.pull(req.params.itemId);
    await p.save();
  }
  res.json({ progress: p });
});

export const addNote = asyncHandler(async (req, res) => {
  if (!(await requireAccess(req, res))) return;
  if (!req.body.text) return res.status(400).json({ message: 'Note text is required.' });
  const p = await getProgress(req.user._id, req.params.bookId);
  p.notes.push({ chapter: Number(req.body.chapter) || 0, text: req.body.text.slice(0, 1000) });
  await p.save();
  res.status(201).json({ progress: p });
});

export const removeNote = asyncHandler(async (req, res) => {
  const p = await Progress.findOne({ user: req.user._id, book: req.params.bookId });
  if (p) {
    p.notes.pull(req.params.itemId);
    await p.save();
  }
  res.json({ progress: p });
});
