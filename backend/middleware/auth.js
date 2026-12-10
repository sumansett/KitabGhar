import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';

const getUserFromRequest = async (req) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const decoded = jwt.verify(header.split(' ')[1], env.jwtSecret);
    const user = await User.findById(decoded.id);
    return user && user.isActive ? user : null;
  } catch {
    return null;
  }
};

export const protect = async (req, res, next) => {
  const user = await getUserFromRequest(req);
  if (!user) return res.status(401).json({ message: 'Not authorised. Please log in again.' });
  req.user = user;
  next();
};

// Attaches req.user when a valid token is present, but never blocks
export const optionalAuth = async (req, _res, next) => {
  req.user = await getUserFromRequest(req);
  next();
};

export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to do this.' });
    }
    next();
  };
