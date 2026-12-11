import Book from '../models/Book.js';
import Review from '../models/Review.js';
import { asyncHandler, notify, userOwnsBook } from '../utils/helpers.js';

// REVIEWS: list / add / delete ratings and reviews

const recalcRating = async (bookId) => {
  const [agg] = await Review.aggregate([
    { $match: { book: bookId } },
    { $group: { _id: '$book', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Book.findByIdAndUpdate(bookId, {
    ratingAvg: agg ? Math.round(agg.avg * 10) / 10 : 0,
    ratingCount: agg ? agg.count : 0,
  });
};

export const listReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ book: req.params.id }).populate('user', 'name').sort({ createdAt: -1 });
  res.json({ reviews });
});

export const addReview = asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating);
  if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
  const book = await Book.findById(req.params.id);
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  if (!(await userOwnsBook(req.user._id, book._id))) {
    return res.status(403).json({ message: 'Only readers who own this book can review it.' });
  }
  const review = await Review.findOneAndUpdate(
    { book: book._id, user: req.user._id },
    { rating, comment: (req.body.comment || '').slice(0, 1500) },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  await recalcRating(book._id);
  notify(book.publisher, 'New review', `${req.user.name} rated "${book.title}" ${rating}/5`, 'info');
  res.status(201).json({ review });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.reviewId);
  if (!review) return res.status(404).json({ message: 'Review not found.' });
  if (req.user.role !== 'admin' && String(review.user) !== String(req.user._id)) {
    return res.status(403).json({ message: 'Not allowed.' });
  }
  await review.deleteOne();
  await recalcRating(review.book);
  res.json({ message: 'Review removed.' });
});
