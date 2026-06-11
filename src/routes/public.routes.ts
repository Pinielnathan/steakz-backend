import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

// GET /api/public/branches — branch locations visible to anyone
router.get('/branches', async (req: Request, res: Response) => {
  try {
    const branches = await prisma.branch.findMany({
      select: { id: true, title: true, city: true },
      orderBy: { title: 'asc' },
    });
    res.json({ success: true, data: branches });
  } catch (error: any) {
    res.status(500).json({ success: false, error: 'Unable to fetch branch locations' });
  }
});

// GET /api/public/branches/:id — single branch info
router.get('/branches/:id', async (req: Request, res: Response) => {
  try {
    const branch = await prisma.branch.findUnique({
      where: { id: parseInt(req.params.id) },
      select: { id: true, title: true, city: true },
    });
    if (!branch) {
      return res.status(404).json({ success: false, error: 'Branch not found' });
    }
    res.json({ success: true, data: branch });
  } catch (error: any) {
    res.status(500).json({ success: false, error: 'Unable to fetch branch' });
  }
});

// GET /api/public/menu — all available menu items across all branches
// Optional query: ?branchId=1
router.get('/menu', async (req: Request, res: Response) => {
  try {
    const branchId = req.query.branchId ? parseInt(req.query.branchId as string) : undefined;
    const items = await prisma.menuItem.findMany({
      where: {
        available: true,
        ...(branchId ? { branchId } : {}),
      },
      include: { branch: { select: { id: true, title: true, city: true } } },
      orderBy: [{ branchId: 'asc' }, { category: 'asc' }, { name: 'asc' }],
    });
    res.json({ success: true, data: items });
  } catch (error: any) {
    res.status(500).json({ success: false, error: 'Unable to fetch menu' });
  }
});

export default router;
