import Book from '../models/Book.js';
import Payout from '../models/Payout.js';
import User from '../models/User.js';

export const AUTHOR_SHARE_PERCENT = 70;

/**
 * Computes sales, author share, paid total, and balance due for one or all authors.
 */
export async function buildAuthorSummaries(authorId = null) {
  const userQuery = authorId ? { _id: authorId } : { role: 'author' };
  const bookMatch = authorId ? { publisher: authorId } : {};
  const payoutMatch = authorId ? { author: authorId } : {};

  const [authors, bookStats, payoutStats] = await Promise.all([
    User.find(userQuery).select('name email role createdAt').lean(),
    Book.aggregate([
      { $match: bookMatch },
      {
        $group: {
          _id: '$publisher',
          bookCount: { $sum: 1 },
          copiesSold: { $sum: '$sales' },
          grossSales: { $sum: { $multiply: ['$sales', '$price'] } },
        },
      },
    ]),
    Payout.aggregate([
      { $match: payoutMatch },
      {
        $group: {
          _id: '$author',
          totalPaid: { $sum: '$amount' },
          payoutCount: { $sum: 1 },
          lastPaidAt: { $max: '$createdAt' },
        },
      },
    ]),
  ]);

  const booksByAuthor = Object.fromEntries(bookStats.map((b) => [String(b._id), b]));
  const paidByAuthor = Object.fromEntries(payoutStats.map((p) => [String(p._id), p]));

  // Include non-'author' publishers (e.g. admins) who have sales or payouts when listing all
  const knownIds = new Set(authors.map((a) => String(a._id)));
  const extraIds = [...new Set([...Object.keys(booksByAuthor), ...Object.keys(paidByAuthor)])].filter((id) => !knownIds.has(id));
  const extraUsers = extraIds.length ? await User.find({ _id: { $in: extraIds } }).select('name email role createdAt').lean() : [];

  return [...authors, ...extraUsers]
    .map((u) => {
      const id = String(u._id);
      const b = booksByAuthor[id] || {};
      const p = paidByAuthor[id] || {};
      const grossSales = b.grossSales || 0;
      const authorEarnings = Math.round((grossSales * AUTHOR_SHARE_PERCENT) / 100);
      const totalPaid = p.totalPaid || 0;
      const balanceDue = Math.max(0, authorEarnings - totalPaid);

      return {
        author: { _id: u._id, name: u.name, email: u.email, role: u.role },
        bookCount: b.bookCount || 0,
        copiesSold: b.copiesSold || 0,
        grossSales,
        sharePercent: AUTHOR_SHARE_PERCENT,
        authorEarnings,
        totalPaid,
        balanceDue,
        payoutCount: p.payoutCount || 0,
        lastPaidAt: p.lastPaidAt || null,
      };
    })
    .sort((a, b) => b.balanceDue - a.balanceDue || b.grossSales - a.grossSales);
}
