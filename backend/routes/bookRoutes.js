import { Router } from 'express';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { uploadBookFiles } from '../middleware/upload.js';
import * as books from '../controllers/bookController.js';
import * as reviews from '../controllers/reviewController.js';

const router = Router();
// Catalogue (public) - fixed paths MUST stay above '/:id'
router.get('/', books.listBooks);
router.get('/featured', books.featuredBooks);
router.get('/categories', books.categories);
router.get('/recommendations', protect, books.recommendations);
router.get('/mine', protect, authorize('author', 'admin'), books.myBooks);
router.get('/mine/payouts', protect, authorize('author', 'admin'), books.myPayouts);
// Author / admin upload & manage
router.post('/', protect, authorize('author', 'admin'), uploadBookFiles, books.createBook);
router.get('/:id/cover', books.getBookCover);
router.get('/:id', optionalAuth, books.getBook);
router.put('/:id', protect, authorize('author', 'admin'), uploadBookFiles, books.updateBook);
router.delete('/:id', protect, authorize('author', 'admin'), books.deleteBook);
// Reading + protected file download
router.get('/:id/read', protect, books.readBook);
router.get('/:id/download', protect, books.downloadBook);
// Reviews of a book
router.get('/:id/reviews', reviews.listReviews);
router.post('/:id/reviews', protect, reviews.addReview);

export default router;
