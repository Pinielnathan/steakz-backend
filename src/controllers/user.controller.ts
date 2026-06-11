import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { userService } from '../services/user.service.js';

export class UserController {
  async getAll(req: Request, res: Response) {
    try {
      const users = await userService.getAll();
      res.json({ success: true, data: users });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const user = await userService.create(req.body);
      res.status(201).json({ success: true, data: user });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async adminUpdate(req: Request, res: Response) {
    try {
      const user = await userService.adminUpdate(req.params.id as string, req.body);
      res.json({ success: true, data: user });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async delete(req: AuthRequest, res: Response) {
    try {
      await userService.delete(req.params.id as string, req.user!.id);
      res.json({ success: true, data: { id: req.params.id } });
    } catch (error: any) {
      const status = error.message === 'User not found' ? 404 : 400;
      res.status(status).json({ success: false, error: error.message });
    }
  }

  async assignBranch(req: Request, res: Response) {
    try {
      const userId = req.params.id as string;
      const branchId = parseInt(req.body.branchId);
      if (isNaN(branchId)) {
        return res.status(400).json({ success: false, error: 'branchId must be a number' });
      }
      const user = await userService.assignBranch(userId, branchId);
      res.json({ success: true, data: user });
    } catch (error: any) {
      const status = error.message === 'Branch not found' ? 404 : 400;
      res.status(status).json({ success: false, error: error.message });
    }
  }

  async updateProfile(req: AuthRequest, res: Response) {
    try {
      const user = await userService.updateProfile(req.user!.id, req.body);
      res.json({ success: true, data: user });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async getStats(req: Request, res: Response) {
    try {
      const stats = await userService.getStats();
      res.json({ success: true, data: stats });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

export const userController = new UserController();
