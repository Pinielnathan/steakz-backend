import { Request, Response } from 'express';
import { branchService } from '../services/branch.service.js';

export class BranchController {
  async create(req: Request, res: Response) {
    try {
      const branch = await branchService.create(req.body);
      res.status(201).json({
        success: true,
        data: branch
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  }

  async getAll(req: Request, res: Response) {
    try {
      const branches = await branchService.getAll();
      res.json({
        success: true,
        data: branches
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const branch = await branchService.getById(parseInt(req.params.id));
      res.json({
        success: true,
        data: branch
      });
    } catch (error: any) {
      const status = error.message === 'Branch not found' ? 404 : 400;
      res.status(status).json({
        success: false,
        error: error.message
      });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const branch = await branchService.update(parseInt(req.params.id), req.body);
      res.json({
        success: true,
        data: branch
      });
    } catch (error: any) {
      const status = error.message === 'Branch not found' ? 404 : 400;
      res.status(status).json({
        success: false,
        error: error.message
      });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      await branchService.delete(parseInt(req.params.id));
      res.json({
        success: true,
        data: { message: 'Branch deleted successfully' }
      });
    } catch (error: any) {
      const status = error.message === 'Branch not found' ? 404 : 400;
      res.status(status).json({
        success: false,
        error: error.message
      });
    }
  }
}

export const branchController = new BranchController();
