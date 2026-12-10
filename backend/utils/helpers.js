import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import Notification from '../models/Notification.js';
import Order from '../models/Order.js';

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const signToken = (id) => jwt.sign({ id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const notify = (user, title, message = '', type = 'info', link = '') =>
  Notification.create({ user, title, message, type, link }).catch(() => {});

export const notifyMany = (userIds, title, message = '', type = 'info', link = '') =>
  Notification.insertMany(userIds.map((user) => ({ user, title, message, type, link }))).catch(() => {});

export const userOwnsBook = async (userId, bookId) => !!(await Order.exists({ user: userId, book: bookId, status: 'paid' }));

// A user may read a book if they bought it, are the publisher, or are an admin
export const canAccessBook = async (user, book) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (String(book.publisher?._id || book.publisher) === String(user._id)) return true;
  return userOwnsBook(user._id, book._id);
};

// "## Chapter title" lines split pasted text into chapters
export const parseChapters = (text = '') => {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const parts = trimmed.split(/^##\s+/m).filter(Boolean);
  if (!/^##\s+/m.test(trimmed)) return [{ title: 'Chapter 1', text: trimmed }];
  return parts.map((part, i) => {
    const [first, ...rest] = part.split('\n');
    return { title: first.trim() || `Chapter ${i + 1}`, text: rest.join('\n').trim() };
  });
};

export const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  bio: u.bio,
  createdAt: u.createdAt,
});
