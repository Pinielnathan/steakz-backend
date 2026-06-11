import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { orderService } from '../services/order.service.js';

export class OrderController {
  async create(req: AuthRequest, res: Response) {
    try {
      if (!req.user || !req.user.branchId) {
        return res.status(400).json({ success: false, error: 'User must be assigned to a branch to create orders' });
      }

      const order = await orderService.create({
        items: req.body.items,
        branchId: req.user.branchId
      });

      res.status(201).json({
        success: true,
        data: order
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }

  async getAll(req: AuthRequest, res: Response) {
    try {
      const orders = await orderService.getAll(req.user!);
      res.json({
        success: true,
        data: orders
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  async getById(req: AuthRequest, res: Response) {
    try {
      const order = await orderService.getById(req.params.id as string, req.user!);
      res.json({
        success: true,
        data: order
      });
    } catch (error: any) {
      const status = error.message.includes('Forbidden') ? 403 : 
                     error.message === 'Order not found' ? 404 : 400;
      res.status(status).json({
        success: false,
        error: error.message
      });
    }
  }

  async updateStatus(req: AuthRequest, res: Response) {
    try {
      const { status } = req.body;
      const order = await orderService.updateStatus(req.params.id as string, status, req.user!);
      res.json({
        success: true,
        data: order
      });
    } catch (error: any) {
      const status = error.message.includes('Forbidden') ? 403 : 
                     error.message === 'Order not found' ? 404 : 400;
      res.status(status).json({
        success: false,
        error: error.message
      });
    }
  }
}

export const orderController = new OrderController();
