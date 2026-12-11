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

export function streamFromGridFS(fileId, res) {
  const stream = getBucket().openDownloadStream(fileId);
  stream.on('error', () => {
    if (!res.headersSent) res.status(404).json({ message: 'File is missing on the server.' });
  });
  stream.pipe(res);
}
