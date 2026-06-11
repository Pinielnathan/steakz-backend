import { prisma } from '../lib/prisma.js';
import { Role } from '../middleware/rbac.middleware.js';

export class MenuService {
  async getPublic(branchId?: number) {
    return prisma.menuItem.findMany({
      where: {
        available: true,
        ...(branchId ? { branchId } : {}),
      },
      include: { branch: { select: { title: true, city: true } } },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  async getAll(user: { id: string; role: string; branchId?: number | null }) {
    if (user.role === Role.ADMIN || user.role === Role.HQ_MANAGER) {
      return prisma.menuItem.findMany({
        include: { branch: { select: { title: true } } },
        orderBy: [{ branchId: 'asc' }, { category: 'asc' }, { name: 'asc' }],
      });
    }
    if (!user.branchId) throw new Error('User is not assigned to a branch');
    return prisma.menuItem.findMany({
      where: { branchId: user.branchId },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  async create(
    data: { name: string; description?: string; price: number; category?: string; branchId?: number },
    user: { id: string; role: string; branchId?: number | null },
  ) {
    let branchId: number;
    if (user.role === Role.ADMIN || user.role === Role.HQ_MANAGER) {
      if (!data.branchId) throw new Error('branchId is required for this role');
      branchId = data.branchId;
    } else {
      if (!user.branchId) throw new Error('User is not assigned to a branch');
      branchId = user.branchId;
    }

    return prisma.menuItem.create({
      data: {
        name: data.name,
        description: data.description,
        price: data.price,
        category: data.category ?? 'Mains',
        branchId,
      },
      include: { branch: { select: { title: true } } },
    });
  }

  async update(
    id: number,
    data: { name?: string; description?: string; price?: number; category?: string; available?: boolean },
    user: { id: string; role: string; branchId?: number | null },
  ) {
    const item = await prisma.menuItem.findUnique({ where: { id } });
    if (!item) throw new Error('Menu item not found');

    if (user.role === Role.BRANCH_MANAGER && item.branchId !== user.branchId) {
      throw new Error('Forbidden: Cannot manage menu items for other branches');
    }

    return prisma.menuItem.update({ where: { id }, data, include: { branch: { select: { title: true } } } });
  }

  async delete(id: number, user: { id: string; role: string; branchId?: number | null }) {
    const item = await prisma.menuItem.findUnique({ where: { id } });
    if (!item) throw new Error('Menu item not found');

    if (user.role === Role.BRANCH_MANAGER && item.branchId !== user.branchId) {
      throw new Error('Forbidden: Cannot manage menu items for other branches');
    }

    return prisma.menuItem.delete({ where: { id } });
  }
}

export const menuService = new MenuService();
