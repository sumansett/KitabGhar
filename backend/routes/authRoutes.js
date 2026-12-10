import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import * as auth from '../controllers/authController.js';

const router = Router();
// Register, login, admin login, current user, profile
router.post('/register', auth.register);
router.post('/login', auth.login);
router.post('/admin-login', auth.adminLogin);
router.get('/me', protect, auth.me);
router.put('/profile', protect, auth.updateProfile);

export default router;
