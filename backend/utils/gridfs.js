import fs from 'fs';
import mongoose from 'mongoose';

const getBucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'bookFiles' });

/**
 * Streams a local uploaded file into MongoDB GridFS so files persist across ephemeral deploys.
 */
export function uploadToGridFS(localPath, filename, contentType = 'application/octet-stream') {
  return new Promise((resolve, reject) => {
    const stream = getBucket().openUploadStream(filename, { contentType });
    fs.createReadStream(localPath)
      .pipe(stream)
      .on('error', reject)
      .on('finish', () => resolve(stream.id));
  });
}

export async function deleteFromGridFS(fileId) {
  if (!fileId) return;
  try {
    await getBucket().delete(fileId);
  } catch {
    // Ignore missing GridFS files
  }
}

export async function existsInGridFS(fileId) {
  if (!fileId) return false;
  try {
    const files = await getBucket().find({ _id: fileId }).limit(1).toArray();
    return files.length > 0;
  } catch {
    return false;
  }
}

export async function streamFromGridFS(fileId, res) {
  try {
    const files = await getBucket().find({ _id: fileId }).limit(1).toArray();
    if (!files.length) {
      if (!res.headersSent) res.status(404).json({ message: 'File is missing on the server.' });
      return;
    }
    if (files[0].length) res.setHeader('Content-Length', String(files[0].length));
    res.setHeader('Cache-Control', 'private, max-age=300');
    const stream = getBucket().openDownloadStream(fileId);
    stream.on('error', () => {
      if (!res.headersSent) res.status(404).json({ message: 'File is missing on the server.' });
    });
    stream.pipe(res);
  } catch {
    if (!res.headersSent) res.status(500).json({ message: 'Failed to read book file.' });
  }
}
