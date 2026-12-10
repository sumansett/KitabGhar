import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import * as n from '../controllers/notificationController.js';

const router = Router();
router.get('/', protect, n.myNotifications);
router.put('/read-all', protect, n.markAllRead);

export default router;
