import { Router } from 'express';
import authRouter from './auth.routes.js';
import branchRouter from './branch.routes.js';
import expenseRouter from './expense.routes.js';
import orderRouter from './order.routes.js';
import userRouter from './user.routes.js';
import publicRouter from './public.routes.js';
import menuRouter from './menu.routes.js';

const router = Router();

/**
 * @route   GET /health
 * @desc    Basic health check for the API
 * @access  Public
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    data: "OK"
  });
});

/**
 * Open Area — no authentication required (PUBLIC role per spec)
 */
router.use('/public', publicRouter);

/**
 * Mount Authentication Routes
 */
router.use('/auth', authRouter);

/**
 * Mount Branch Management Routes
 */
router.use('/branches', branchRouter);

/**
 * Mount Expense Management Routes
 */
router.use('/expenses', expenseRouter);

/**
 * Mount Order Management Routes
 */
router.use('/orders', orderRouter);
router.use('/users', userRouter);
router.use('/menu', menuRouter);

export default router;
