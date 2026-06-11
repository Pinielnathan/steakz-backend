import { prisma } from '../lib/prisma.js';
import { Role } from '../middleware/rbac.middleware.js';

export interface OrderItemInput {
  name: string;
  price: number;
  quantity: number;
}

export class OrderService {
  /**
   * Create a new order with items using a Prisma Transaction
   */
  async create(data: { items: OrderItemInput[]; branchId: number }) {
    if (!data.items || data.items.length === 0) {
      throw new Error('Order must contain at least one item');
    }

    // Calculate total value
    const totalValue = data.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);

    // Atomic Transaction
    return prisma.$transaction(async (tx) => {
      // 1. Create the Order
      const order = await tx.order.create({
        data: {
          totalValue,
          branchId: data.branchId,
          status: 'PENDING'
        }
      });

      // 2. Create nested OrderItems
      await tx.orderItem.createMany({
        data: data.items.map(item => ({
          orderId: order.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity
        }))
      });

      // 3. Return the complete order with items
      return tx.order.findUnique({
        where: { id: order.id },
        include: { items: true, branch: { select: { title: true } } }
      });
    });
  }

  /**
   * List orders with multi-tenant filtering
   */
  async getAll(user: { id: string; role: string; branchId?: number | null }) {
    // ADMIN and HQ_MANAGER see all
    if (user.role === Role.ADMIN || user.role === Role.HQ_MANAGER) {
      return prisma.order.findMany({
        include: { items: true, branch: { select: { title: true } } },
        orderBy: { createdAt: 'desc' }
      });
    }

    // Others restricted to branch
    if (!user.branchId) {
      throw new Error('User not assigned to a branch');
    }

    return prisma.order.findMany({
      where: { branchId: user.branchId },
      include: { items: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  /**
   * Get specific order with items
   */
  async getById(id: string, user: { id: string; role: string; branchId?: number | null }) {
    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true }
    });

    if (!order) {
      throw new Error('Order not found');
    }

    // Multi-tenant check
    if (user.role !== Role.ADMIN && user.role !== Role.HQ_MANAGER && order.branchId !== user.branchId) {
      throw new Error('Forbidden: Access denied to this order');
    }

    return order;
  }

  /**
   * Update order status
   */
  async updateStatus(id: string, status: string, user: { id: string; role: string; branchId?: number | null }) {
    const order = await this.getById(id, user);

    if (status === 'PAID') {
      throw new Error('Use POST /api/orders/:id/pay to mark an order as paid.');
    }

    if (status === 'COMPLETED' && order.status !== 'PAID') {
      throw new Error(`Order must be PAID before it can be COMPLETED. Current status: "${order.status}".`);
    }

    return prisma.order.update({
      where: { id: order.id },
      data: { status },
      include: { items: true },
    });
  }
}

export const orderService = new OrderService();
