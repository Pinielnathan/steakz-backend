import { Router } from 'express';
import { expenseController } from '../controllers/expense.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { checkRole, Role } from '../middleware/rbac.middleware.js';

const router = Router();

// Apply authentication to all expense routes
router.use(authenticate);

/**
 * @route   POST /api/expenses
 * @desc    Submit a new expense claim
 * @access  Private (Waiters, Branch Managers, HQ Managers)
 */
router.post('/', checkRole([Role.WAITER, Role.CASHIER_CUSTOMER, Role.BRANCH_MANAGER, Role.HQ_MANAGER, Role.ADMIN]), expenseController.create);

/**
 * @route   GET /api/expenses
 * @desc    List expenses (Multi-tenant)
 * @access  Private
 */
router.get('/', expenseController.getAll);

/**
 * @route   PATCH /api/expenses/:id/status
 * @desc    Update expense status (Approve/Reject)
 * @access  Private (Branch Manager, HQ Manager, Admin)
 */
router.patch('/:id/status', checkRole([Role.BRANCH_MANAGER, Role.HQ_MANAGER, Role.ADMIN]), expenseController.updateStatus);

export default router;
