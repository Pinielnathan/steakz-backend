import { prisma } from '../lib/prisma.js';

const VALID_METHODS = ['CASH', 'CARD'];

export class PaymentService {
  async pay(orderId: string, method: string, requestingUser: { id: string; role: string; branchId?: number | null }) {
    const upperMethod = (method || 'CASH').toUpperCase();
    if (!VALID_METHODS.includes(upperMethod)) {
      throw new Error(`Invalid payment method. Must be one of: ${VALID_METHODS.join(', ')}`);
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payment: true },
    });

    if (!order) throw new Error('Order not found');

    if (order.status !== 'PENDING') {
      throw new Error(`Cannot pay an order with status "${order.status}". Only PENDING orders can be paid.`);
    }

    if (order.payment) {
      throw new Error('This order has already been paid.');
    }

    return prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          orderId,
          amount: order.totalValue,
          method: upperMethod,
        },
      });

      const updated = await tx.order.update({
        where: { id: orderId },
        data: { status: 'PAID' },
        include: { items: true, payment: true, branch: { select: { title: true } } },
      });

      return updated;
    });
  }
}

export const paymentService = new PaymentService();
