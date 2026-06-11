import { Router } from 'express';
import { orderController } from '../controllers/order.controller.js';
import { paymentController } from '../controllers/payment.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { checkRole, Role } from '../middleware/rbac.middleware.js';

const router = Router();

// Apply authentication to all order routes
router.use(authenticate);

/**
 * @route   POST /api/orders
 * @desc    Create a new order with items
 * @access  Private (Waiters, Branch Managers, etc.)
 */
router.post('/', checkRole([Role.WAITER, Role.CASHIER_CUSTOMER]), orderController.create);

/**
 * @route   GET /api/orders
 * @desc    List orders (Multi-tenant)
 * @access  Private
 */
router.get('/', orderController.getAll);

/**
 * @route   GET /api/orders/:id
 * @desc    Get order details with items
 * @access  Private
 */
router.get('/:id', orderController.getById);

/**
 * @route   PATCH /api/orders/:id/status
 * @desc    Update order status
 * @access  Private
 */
router.post('/:id/pay', checkRole([Role.CASHIER_CUSTOMER, Role.BRANCH_MANAGER, Role.HQ_MANAGER, Role.ADMIN]), paymentController.pay);
router.patch('/:id/status', checkRole([Role.WAITER, Role.CASHIER_CUSTOMER, Role.BRANCH_MANAGER, Role.HQ_MANAGER, Role.ADMIN]), orderController.updateStatus);

export default router;
