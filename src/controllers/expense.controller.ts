import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { expenseService } from '../services/expense.service.js';

export class ExpenseController {
  async create(req: AuthRequest, res: Response) {
    try {
      if (!req.user || !req.user.branchId) {
        return res.status(400).json({ success: false, error: 'User must be assigned to a branch to submit expenses' });
      }

      const expense = await expenseService.create({
        amount: req.body.amount,
        description: req.body.description,
        userId: req.user.id,
        branchId: req.user.branchId
      });

      res.status(201).json({
        success: true,
        data: expense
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
      const expenses = await expenseService.getAll(req.user!);
      res.json({
        success: true,
        data: expenses
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  async updateStatus(req: AuthRequest, res: Response) {
    try {
      const { status } = req.body;
      const expense = await expenseService.updateStatus(parseInt(req.params.id), status, req.user!);
      res.json({
        success: true,
        data: expense
      });
    } catch (error: any) {
      const status = error.message.includes('Forbidden') ? 403 : 
                     error.message === 'Expense not found' ? 404 : 400;
      res.status(status).json({
        success: false,
        error: error.message
      });
    }
  }
}

export const expenseController = new ExpenseController();
