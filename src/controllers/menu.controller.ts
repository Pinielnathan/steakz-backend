import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { menuService } from '../services/menu.service.js';

export class MenuController {
  async getAll(req: AuthRequest, res: Response) {
    try {
      const items = await menuService.getAll(req.user!);
      res.json({ success: true, data: items });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async create(req: AuthRequest, res: Response) {
    try {
      const item = await menuService.create(req.body, req.user!);
      res.status(201).json({ success: true, data: item });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async update(req: AuthRequest, res: Response) {
    try {
      const item = await menuService.update(parseInt(req.params.id), req.body, req.user!);
      res.json({ success: true, data: item });
    } catch (error: any) {
      const status = error.message.includes('Forbidden') ? 403
        : error.message === 'Menu item not found' ? 404 : 400;
      res.status(status).json({ success: false, error: error.message });
    }
  }

  async delete(req: AuthRequest, res: Response) {
    try {
      await menuService.delete(parseInt(req.params.id), req.user!);
      res.json({ success: true, data: { message: 'Menu item deleted' } });
    } catch (error: any) {
      const status = error.message.includes('Forbidden') ? 403
        : error.message === 'Menu item not found' ? 404 : 400;
      res.status(status).json({ success: false, error: error.message });
    }
  }
}

export const menuController = new MenuController();
