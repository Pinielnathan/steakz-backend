import bcrypt from 'bcrypt';
import { prisma } from '../lib/prisma.js';

const BCRYPT_SALT_ROUNDS = 10;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class UserService {
  async getAll() {
    return prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        branchId: true,
        branch: { select: { title: true } },
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(data: { email: string; password: string; role: string; branchId?: string | number }) {
    if (!data.email || !EMAIL_REGEX.test(data.email)) {
      throw new Error('Please enter a valid email address');
    }

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new Error('User already exists');

    const hashedPassword = await bcrypt.hash(data.password, BCRYPT_SALT_ROUNDS);

    return prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        role: data.role as any,
        branchId: data.branchId ? Number(data.branchId) : null,
      },
      select: {
        id: true,
        email: true,
        role: true,
        branchId: true,
        createdAt: true,
      },
    });
  }

  async adminUpdate(userId: string, data: { email?: string; role?: string; branchId?: string | number | null; password?: string }) {
    if (data.email && !EMAIL_REGEX.test(data.email)) {
      throw new Error('Please enter a valid email address');
    }

    const updateData: any = {};
    if (data.email) updateData.email = data.email;
    if (data.role) updateData.role = data.role;
    if ('branchId' in data) updateData.branchId = data.branchId ? Number(data.branchId) : null;
    if (data.password) updateData.password = await bcrypt.hash(data.password, BCRYPT_SALT_ROUNDS);

    return prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: { id: true, email: true, role: true, branchId: true, branch: { select: { title: true } }, createdAt: true },
    });
  }

  async delete(userId: string, requestingUserId: string) {
    if (userId === requestingUserId) {
      throw new Error('You cannot delete your own account');
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('User not found');

    try {
      await prisma.user.delete({ where: { id: userId } });
    } catch (err: any) {
      if (err.code === 'P2003') {
        throw new Error('Cannot delete this user because they have existing expense claims. Reassign or remove those records first.');
      }
      throw err;
    }
  }

  async assignBranch(userId: string, branchId: number) {
    const branch = await prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch) throw new Error('Branch not found');

    return prisma.user.update({
      where: { id: userId },
      data: { branchId },
      select: { id: true, email: true, role: true, branchId: true, branch: { select: { title: true } }, createdAt: true },
    });
  }

  async updateProfile(userId: string, data: { email?: string; password?: string }) {
    if (data.email && !EMAIL_REGEX.test(data.email)) {
      throw new Error('Please enter a valid email address');
    }

    const updateData: { email?: string; password?: string } = {};

    if (data.email) updateData.email = data.email;
    if (data.password) updateData.password = await bcrypt.hash(data.password, BCRYPT_SALT_ROUNDS);

    return prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: { id: true, email: true, role: true, branchId: true, createdAt: true },
    });
  }

  async getStats() {
    const [totalOrders, totalExpenses, orders, expenses] = await Promise.all([
      prisma.order.count(),
      prisma.expense.count(),
      prisma.order.findMany({ select: { totalValue: true, status: true } }),
      prisma.expense.findMany({ select: { amount: true, status: true } }),
    ]);

    const totalRevenue = orders
      .filter(o => o.status === 'COMPLETED')
      .reduce((sum, o) => sum + Number(o.totalValue), 0);

    const pendingExpenses = expenses.filter(e => e.status === 'PENDING').length;
    const pendingOrders = orders.filter(o => o.status === 'PENDING').length;

    return { ordersCount: totalOrders, expensesCount: totalExpenses, revenue: totalRevenue, pendingExpenses, pendingOrders };
  }
}

export const userService = new UserService();
