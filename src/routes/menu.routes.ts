import { Router } from 'express';
import { menuController } from '../controllers/menu.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { checkRole, Role } from '../middleware/rbac.middleware.js';

const router = Router();

router.use(authenticate);

const canManageMenu = checkRole([Role.BRANCH_MANAGER, Role.HQ_MANAGER, Role.ADMIN]);

// All authenticated users can browse the menu (needed for order creation)
router.get('/', menuController.getAll);
router.post('/', canManageMenu, menuController.create);
router.put('/:id', canManageMenu, menuController.update);
router.delete('/:id', canManageMenu, menuController.delete);

export default router;
