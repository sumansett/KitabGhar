import User from '../models/User.js';
import { asyncHandler, signToken, publicUser } from '../utils/helpers.js';

const normalizeEmail = (e = '') => String(e).trim().toLowerCase();
const emailOk = (e = '') => /^\S+@\S+\.\S+$/.test(e);

export const register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = normalizeEmail(req.body.email);
  const { password, role } = req.body;
  if (!name || !emailOk(email) || !password || password.length < 6) {
    return res.status(400).json({ message: 'Name, a valid email and a password of 6+ characters are required.' });
  }
  if (await User.exists({ email })) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }
  // Public sign-up can only create readers or authors - never admins
  const safeRole = role === 'author' ? 'author' : 'customer';
  const user = await User.create({ name, email, password, role: safeRole });
  res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const { password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password || ''))) {
    return res.status(401).json({ message: 'Incorrect email or password.' });
  }
  if (!user.isActive) return res.status(403).json({ message: 'This account has been deactivated.' });
  user.lastLoginAt = new Date();
  await user.save();
  res.json({ token: signToken(user._id), user: publicUser(user) });
});

// Used only by the admin panel (separate port) - rejects non-admins
export const adminLogin = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const { password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || user.role !== 'admin' || !(await user.comparePassword(password || ''))) {
    return res.status(401).json({ message: 'Invalid admin credentials.' });
  }
  if (!user.isActive) return res.status(403).json({ message: 'This account has been deactivated.' });
  user.lastLoginAt = new Date();
  await user.save();
  res.json({ token: signToken(user._id), user: publicUser(user) });
});

export const me = asyncHandler(async (req, res) => res.json({ user: publicUser(req.user) }));

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio, password, role } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (name) user.name = name;
  if (typeof bio === 'string') user.bio = bio;
  if (role === 'author' && user.role === 'customer') user.role = 'author';
  if (password) {
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    user.password = password;
  }
  await user.save();
  res.json({ user: publicUser(user) });
});
