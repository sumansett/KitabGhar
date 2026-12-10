import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import * as orders from '../controllers/orderController.js';

const router = Router();
router.post('/', protect, orders.createOrder);
router.get('/mine', protect, orders.myOrders);

export default router;
