import Notification from '../models/Notification.js';
import { asyncHandler } from '../utils/helpers.js';

// NOTIFICATIONS: in-app alerts for a user

export const myNotifications = asyncHandler(async (req, res) => {
  const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ notifications: items, unread: items.filter((n) => !n.read).length });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ message: 'ok' });
});
