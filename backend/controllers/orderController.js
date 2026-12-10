import Book from '../models/Book.js';
import Order from '../models/Order.js';
import { asyncHandler, notify, userOwnsBook } from '../utils/helpers.js';

// ORDERS: buying a book (simulated payment) and order history

export const createOrder = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.body.bookId);
  if (!book || book.status !== 'approved') return res.status(404).json({ message: 'Book not available.' });
  if (await userOwnsBook(req.user._id, book._id)) {
    return res.status(409).json({ message: 'You already own this book.' });
  }
  // Payment is simulated for this project. Plug a real gateway in here.
  const order = await Order.create({
    user: req.user._id,
    book: book._id,
    amount: book.price,
    invoiceNo: `KG-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`,
  });
  book.sales += 1;
  await book.save();

  notify(req.user._id, 'Purchase successful', `"${book.title}" is now in your library.`, 'success', `/read/${book._id}`);
  notify(book.publisher, 'You made a sale', `Someone just got "${book.title}".`, 'success');
  res.status(201).json({ order });
});

export const myOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).populate('book', 'title author coverUrl').sort({ createdAt: -1 });
  res.json({ orders });
});
