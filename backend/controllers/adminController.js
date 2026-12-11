import User from '../models/User.js';
import Book from '../models/Book.js';
import Order from '../models/Order.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler, escapeRegex, notify } from '../utils/helpers.js';
import { removeFile, removeCover } from '../middleware/upload.js';
import { deleteFromGridFS } from '../utils/gridfs.js';
import Review from '../models/Review.js';
import Progress from '../models/Progress.js';
import Payout from '../models/Payout.js';
import Category from '../models/Category.js';
import { AUTHOR_SHARE_PERCENT, buildAuthorSummaries } from '../utils/payouts.js';

const MAX_AUDIT_LOGS = 20;

const pruneAuditLogs = async () => {
  const stale = await AuditLog.find().sort({ createdAt: -1, _id: -1 }).skip(MAX_AUDIT_LOGS).select('_id').lean();
  if (stale.length) {
    await AuditLog.deleteMany({ _id: { $in: stale.map((d) => d._id) } });
  }
};

const log = (admin, action, target = '', meta = {}) =>
  AuditLog.create({ admin: admin._id, action, target, meta })
    .then(pruneAuditLogs)
    .catch(() => {});
const pageOf = (req, def = 15) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || def));
  return { page, limit, skip: (page - 1) * limit };
};

const localDateKey = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const localTzOffset = () => {
  const off = -new Date().getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const abs = Math.abs(off);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
};

export const stats = asyncHandler(async (_req, res) => {
  const since = new Date();
  since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);
  const timezone = localTzOffset();

  const [users, authors, books, pending, orders, revenueAgg, daily, topBooks, recentOrders, byCategory, authorSummaries] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'author' }),
    Book.countDocuments({ status: 'approved' }),
    Book.countDocuments({ status: 'pending' }),
    Order.countDocuments(),
    Order.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Order.aggregate([
      { $match: { status: 'paid', createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone } }, orders: { $sum: 1 }, revenue: { $sum: '$amount' } } },
    ]),
    Book.find({ status: 'approved' }).sort({ sales: -1 }).limit(5).select('title author sales price coverUrl'),
    Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name').populate('book', 'title'),
    Book.aggregate([{ $match: { status: 'approved' } }, { $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    buildAuthorSummaries(),
  ]);

  const dailyMap = Object.fromEntries(daily.map((d) => [d._id, d]));
  const series = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = localDateKey(d);
    series.push({ date: key, orders: dailyMap[key]?.orders || 0, revenue: dailyMap[key]?.revenue || 0 });
  }

  const revenue = revenueAgg[0]?.total || 0;
  const authorEarnings = authorSummaries.reduce((s, a) => s + a.authorEarnings, 0);
  const totalPaid = authorSummaries.reduce((s, a) => s + a.totalPaid, 0);
  const adminProfit = Math.max(0, revenue - authorEarnings);
  const adminSharePercent = 100 - AUTHOR_SHARE_PERCENT;

  res.json({
    totals: { readers: users, authors, books, pendingBooks: pending, orders, revenue, authorEarnings, totalPaid, adminProfit, adminSharePercent },
    series,
    topBooks,
    recentOrders,
    byCategory: byCategory.map((c) => ({ name: c._id, count: c.count })),
  });
});

/* ---- Users ---- */
export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageOf(req);
  const q = {};
  if (req.query.role) q.role = req.query.role;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    q.$or = [{ name: rx }, { email: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(q),
  ]);
  res.json({ users, total, page, pages: Math.ceil(total / limit) || 1 });
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  if (String(user._id) === String(req.user._id)) {
    return res.status(400).json({ message: 'You cannot change your own role or status.' });
  }
  const changes = {};
  if (['customer', 'author', 'admin'].includes(req.body.role)) changes.role = req.body.role;
  if (typeof req.body.isActive === 'boolean') changes.isActive = req.body.isActive;
  Object.assign(user, changes);
  await user.save();
  log(req.user, 'user.update', user.email, changes);
  res.json({ user });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  if (String(user._id) === String(req.user._id)) return res.status(400).json({ message: 'You cannot delete yourself.' });
  await user.deleteOne();
  log(req.user, 'user.delete', user.email);
  res.json({ message: 'User deleted.' });
});

/* ---- Books ---- */
export const listBooks = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageOf(req);
  const q = {};
  if (req.query.status) q.status = req.query.status;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    q.$or = [{ title: rx }, { author: rx }];
  }
  const [books, total] = await Promise.all([
    Book.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('publisher', 'name email'),
    Book.countDocuments(q),
  ]);
  res.json({ books, total, page, pages: Math.ceil(total / limit) || 1 });
});

export const setBookStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(status)) return res.status(400).json({ message: 'Invalid status.' });
  const book = await Book.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  notify(
    book.publisher,
    status === 'approved' ? 'Your book is live' : `Your book was ${status}`,
    `"${book.title}" is now ${status}.`,
    status === 'approved' ? 'success' : 'warning',
    status === 'approved' ? `/book/${book._id}` : ''
  );
  log(req.user, `book.${status}`, book.title);
  res.json({ book });
});

export const toggleFeatured = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  book.featured = !book.featured;
  await book.save();
  log(req.user, book.featured ? 'book.feature' : 'book.unfeature', book.title);
  res.json({ book });
});

export const removeBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).select('+filePath +fileId');
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  removeFile(book.filePath);
  await deleteFromGridFS(book.fileId);
  removeCover(book.coverUrl);
  await Promise.all([Book.deleteOne({ _id: book._id }), Review.deleteMany({ book: book._id }), Progress.deleteMany({ book: book._id })]);
  log(req.user, 'book.delete', book.title);
  res.json({ message: 'Book deleted.' });
});

/* ---- Orders & audit ---- */
export const listOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageOf(req);
  const [orders, total] = await Promise.all([
    Order.find().sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email').populate('book', 'title'),
    Order.countDocuments(),
  ]);
  res.json({ orders, total, page, pages: Math.ceil(total / limit) || 1 });
});

export const auditLogs = asyncHandler(async (req, res) => {
  await pruneAuditLogs();
  const { page, limit, skip } = pageOf(req, MAX_AUDIT_LOGS);
  const [logs, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).populate('admin', 'name'),
    AuditLog.countDocuments(),
  ]);
  res.json({ logs, total, page, pages: Math.ceil(total / limit) || 1 });
});

/* ---- Author payouts ---- */
export const listPayouts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageOf(req, 15);
  const [authors, payouts, total] = await Promise.all([
    buildAuthorSummaries(),
    Payout.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name email')
      .populate('paidBy', 'name'),
    Payout.countDocuments(),
  ]);

  const totals = authors.reduce(
    (acc, a) => ({
      grossSales: acc.grossSales + a.grossSales,
      authorEarnings: acc.authorEarnings + a.authorEarnings,
      totalPaid: acc.totalPaid + a.totalPaid,
      balanceDue: acc.balanceDue + a.balanceDue,
      adminProfit: acc.adminProfit + Math.max(0, a.grossSales - a.authorEarnings),
    }),
    { grossSales: 0, authorEarnings: 0, totalPaid: 0, balanceDue: 0, adminProfit: 0 }
  );

  res.json({ sharePercent: AUTHOR_SHARE_PERCENT, totals, authors, payouts, total, page, pages: Math.ceil(total / limit) || 1 });
});

export const createPayout = asyncHandler(async (req, res) => {
  const { authorId, amount, method = 'bank_transfer', reference = '', note = '' } = req.body;
  const numAmount = Math.round(Number(amount));
  if (!authorId || !Number.isFinite(numAmount) || numAmount <= 0) {
    return res.status(400).json({ message: 'Valid author and payout amount (> 0) are required.' });
  }
  if (!['bank_transfer', 'upi', 'manual'].includes(method)) {
    return res.status(400).json({ message: 'Invalid payment method.' });
  }

  const author = await User.findById(authorId);
  if (!author) return res.status(404).json({ message: 'Author not found.' });

  const [summary] = await buildAuthorSummaries(author._id);
  const payout = await Payout.create({
    author: author._id,
    paidBy: req.user._id,
    amount: numAmount,
    grossSales: summary?.grossSales || 0,
    sharePercent: AUTHOR_SHARE_PERCENT,
    method,
    reference: String(reference).trim(),
    note: String(note).trim(),
  });

  notify(
    author._id,
    'Payout recorded',
    `You received a payout of ₹${numAmount} for your book sales.`,
    'success',
    '/author'
  );
  log(req.user, 'payout.create', author.email, { amount: numAmount, method, reference: payout.reference });

  res.status(201).json({ payout });
});

/* ---- Categories ---- */
export const addCategory = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ message: 'Category name is required.' });

  const existing = await Category.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, 'i') });
  if (existing) return res.status(200).json({ category: existing, existed: true });

  const category = await Category.create({ name });
  log(req.user, 'category.create', category.name);
  res.status(201).json({ category });
});
