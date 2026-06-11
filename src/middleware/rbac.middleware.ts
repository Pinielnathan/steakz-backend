import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware.js';

// RBAC Tiers from gemini.md
export enum Role {
  PUBLIC = 'PUBLIC',                      // Role 0
  HQ_MANAGER = 'HQ_MANAGER',              // Role 1
  BRANCH_MANAGER = 'BRANCH_MANAGER',      // Role 2
  ADMIN = 'ADMIN',                        // Role 3
  CASHIER_CUSTOMER = 'CASHIER_CUSTOMER',  // Role 4 & 6
  WAITER = 'WAITER'                       // Role 5
}

/**
 * Middleware to check if the authenticated user has the required role.
 * @param allowedRoles Array of roles that are permitted to access the resource.
 */
export const checkRole = (allowedRoles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.'
      });
    }

    if (!allowedRoles.includes(req.user.role as Role)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Insufficient permissions for this operation.'
      });
    }

    next();
  };
};

/**
 * Convenience middleware for single role checks
 */
export const authorize = (role: Role) => checkRole([role]);
