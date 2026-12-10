import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import * as lib from '../controllers/libraryController.js';

const router = Router();
router.get('/', protect, lib.myLibrary);
router.put('/:bookId/progress', protect, lib.saveProgress);
router.post('/:bookId/bookmarks', protect, lib.addBookmark);
router.delete('/:bookId/bookmarks/:itemId', protect, lib.removeBookmark);
router.post('/:bookId/notes', protect, lib.addNote);
router.delete('/:bookId/notes/:itemId', protect, lib.removeNote);

export default router;
