import { Router } from 'express';
import { userController } from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize, checkRole, Role } from '../middleware/rbac.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', checkRole([Role.ADMIN, Role.HQ_MANAGER]), userController.getAll);
router.post('/', authorize(Role.ADMIN), userController.create);
router.get('/stats', authorize(Role.ADMIN), userController.getStats);
router.patch('/profile', authenticate, userController.updateProfile);
router.patch('/:id', authorize(Role.ADMIN), userController.adminUpdate);
router.delete('/:id', authorize(Role.ADMIN), userController.delete);
router.patch('/:id/assign-branch', checkRole([Role.ADMIN, Role.HQ_MANAGER]), userController.assignBranch);

export default router;
