import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import * as admin from '../controllers/adminController.js';

const router = Router();
router.use(protect, authorize('admin')); // every route below is admin-only

router.get('/stats', admin.stats);
router.get('/users', admin.listUsers);
router.put('/users/:id', admin.updateUser);
router.delete('/users/:id', admin.deleteUser);
router.get('/books', admin.listBooks);
router.post('/categories', admin.addCategory);
router.put('/books/:id/status', admin.setBookStatus);
router.put('/books/:id/feature', admin.toggleFeatured);
router.delete('/books/:id', admin.removeBook);
router.get('/orders', admin.listOrders);
router.get('/payouts', admin.listPayouts);
router.post('/payouts', admin.createPayout);
router.get('/audit', admin.auditLogs);

export default router;
