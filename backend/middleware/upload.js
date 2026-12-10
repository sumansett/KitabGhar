import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { env, uploadsDir } from '../config/env.js';

const coversDir = path.join(uploadsDir, 'covers');
const booksDir = path.join(uploadsDir, 'books');
[coversDir, booksDir].forEach((d) => fs.mkdirSync(d, { recursive: true }));

const storage = multer.diskStorage({
  destination: (_req, file, cb) => cb(null, file.fieldname === 'cover' ? coversDir : booksDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (file.fieldname === 'cover') {
    return ['.jpg', '.jpeg', '.png', '.webp'].includes(ext)
      ? cb(null, true)
      : cb(new Error('Cover must be a JPG, PNG or WEBP image.'));
  }
  return ['.epub', '.pdf', '.mobi', '.txt'].includes(ext)
    ? cb(null, true)
    : cb(new Error('Book file must be EPUB, PDF, MOBI or TXT.'));
};

export const uploadBookFiles = multer({
  storage,
  fileFilter,
  limits: { fileSize: env.maxFileSizeMb * 1024 * 1024 },
}).fields([
  { name: 'cover', maxCount: 1 },
  { name: 'file', maxCount: 1 },
]);

export const removeFile = (filePath) => {
  if (filePath && fs.existsSync(filePath)) fs.unlink(filePath, () => {});
};

export const removeCover = (coverUrl) => {
  if (coverUrl && coverUrl.startsWith('/uploads/covers/')) {
    removeFile(path.join(uploadsDir, 'covers', path.basename(coverUrl)));
  }
};
