import { prisma } from '../lib/prisma.js';
import { Role } from '../middleware/rbac.middleware.js';

export class ExpenseService {
  /**
   * Create a new expense linked to the user's branch
   */
  async create(data: { amount: number; description: string; userId: string; branchId: number }) {
    return prisma.expense.create({
      data: {
        amount: data.amount,
        description: data.description,
        userId: data.userId,
        branchId: data.branchId
      },
      include: { branch: { select: { title: true } } },
    });
  }

  /**
   * List expenses with multi-tenant filtering
   */
  async getAll(user: { id: string; role: string; branchId?: number | null }) {
    // HQ_MANAGER and ADMIN can see all expenses
    if (user.role === Role.HQ_MANAGER || user.role === Role.ADMIN) {
      return prisma.expense.findMany({
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { email: true } }, branch: { select: { title: true } } }
      });
    }

    // Others are restricted to their branch
    if (!user.branchId) {
      throw new Error('User is not assigned to a branch');
    }

    return prisma.expense.findMany({
      where: { branchId: user.branchId },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { email: true } } }
    });
  }

  /**
   * Update expense status with RBAC and escalation rules
   */
  async updateStatus(id: number, status: string, user: { id: string; role: string; branchId?: number | null }) {
    const expense = await prisma.expense.findUnique({
      where: { id },
      include: { user: { select: { role: true } } },
    });

    if (!expense) {
      throw new Error('Expense not found');
    }

    // No one can approve/reject their own expense claim
    if (expense.userId === user.id) {
      throw new Error('You cannot approve or reject your own expense claim');
    }

    const submitterRole = expense.user.role;

    // BRANCH_MANAGER expenses must be escalated to HQ_MANAGER or ADMIN
    if (submitterRole === Role.BRANCH_MANAGER && user.role === Role.BRANCH_MANAGER) {
      throw new Error('Branch Manager expenses must be reviewed by HQ Manager or Admin');
    }

    // BRANCH_MANAGER can only approve staff from their own branch, under £100
    if (user.role === Role.BRANCH_MANAGER) {
      if (expense.branchId !== user.branchId) {
        throw new Error('Forbidden: Cannot manage expenses for other branches');
      }
      if (Number(expense.amount) >= 100 && status === 'APPROVED') {
        throw new Error('Forbidden: Expenses >= £100 must be escalated to HQ Manager');
      }
    }

    return prisma.expense.update({
      where: { id },
      data: { status },
    });
  }
}

export const expenseService = new ExpenseService();
