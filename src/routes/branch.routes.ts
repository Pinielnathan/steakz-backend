import { Router } from 'express';
import { branchController } from '../controllers/branch.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize, checkRole, Role } from '../middleware/rbac.middleware.js';

const router = Router();

// Apply authentication to all branch routes
router.use(authenticate);

/**
 * @route   POST /api/branches
 * @desc    Create a new branch
 * @access  Private (ADMIN only)
 */
router.post('/', checkRole([Role.ADMIN, Role.HQ_MANAGER]), branchController.create);

/**
 * @route   GET /api/branches
 * @desc    Get all branches
 * @access  Private (ADMIN, HQ_MANAGER)
 */
router.get('/', checkRole([Role.ADMIN, Role.HQ_MANAGER]), branchController.getAll);

/**
 * @route   GET /api/branches/:id
 * @desc    Get a single branch
 * @access  Private (ADMIN, HQ_MANAGER)
 */
router.get('/:id', checkRole([Role.ADMIN, Role.HQ_MANAGER]), branchController.getById);

/**
 * @route   PUT /api/branches/:id
 * @desc    Update a branch
 * @access  Private (ADMIN only)
 */
router.put('/:id', authorize(Role.ADMIN), branchController.update);

/**
 * @route   DELETE /api/branches/:id
 * @desc    Delete a branch
 * @access  Private (ADMIN only)
 */
router.delete('/:id', authorize(Role.ADMIN), branchController.delete);

export default router;
