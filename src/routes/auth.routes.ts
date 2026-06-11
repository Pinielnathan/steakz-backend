import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';

const router = Router();

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and get token
 * @access  Public
 */
router.post('/login', authController.login);

export default router;
