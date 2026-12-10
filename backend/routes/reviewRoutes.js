import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import * as reviews from '../controllers/reviewController.js';

const router = Router();
router.delete('/:reviewId', protect, reviews.deleteReview);

export default router;
