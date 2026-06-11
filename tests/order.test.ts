import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/index.js';
import { prisma } from '../src/lib/prisma.js';
import bcrypt from 'bcrypt';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

describe('Order System Integration Tests', () => {
  let branchAId: number;
  let managerAToken: string;
  let waiterAToken: string;

  beforeAll(async () => {
    // Clean up
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.user.deleteMany();
    await prisma.branch.deleteMany();

    // Setup Branch
    const branchA = await prisma.branch.create({ data: { title: 'Branch A', city: 'London' } });
    branchAId = branchA.id;

    const password = await bcrypt.hash('Password123!', 10);

    // Setup Users
    const managerA = await prisma.user.create({
      data: { email: 'managerA@steakz.com', password, role: 'BRANCH_MANAGER', branchId: branchAId }
    });
    const waiterA = await prisma.user.create({
      data: { email: 'waiterA@steakz.com', password, role: 'WAITER', branchId: branchAId }
    });

    // Generate Tokens
    managerAToken = jwt.sign({ id: managerA.id, email: managerA.email, role: managerA.role, branchId: branchAId }, JWT_SECRET);
    waiterAToken = jwt.sign({ id: waiterA.id, email: waiterA.email, role: waiterA.role, branchId: branchAId }, JWT_SECRET);
  });

  afterAll(async () => {
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.user.deleteMany();
    await prisma.branch.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/orders', () => {
    it('should successfully create an order with nested items using a transaction', async () => {
      const orderData = {
        items: [
          { name: 'Sirloin Steak', price: 25.50, quantity: 2 },
          { name: 'Red Wine', price: 12.00, quantity: 1 }
        ]
      };

      const response = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${waiterAToken}`)
        .send(orderData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.branchId).toBe(branchAId);
      // Total value: (25.5 * 2) + (12 * 1) = 63.00
      expect(Number(response.body.data.totalValue)).toBe(63.00);
      expect(response.body.data.items).toHaveLength(2);
    });

    it('should fail if items list is empty', async () => {
      const response = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${waiterAToken}`)
        .send({ items: [] });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/orders', () => {
    it('should list all orders for the branch', async () => {
      const response = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${managerAToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0]).toHaveProperty('items');
    });
  });

  describe('GET /api/orders/:id', () => {
    it('should get a specific order with its items', async () => {
      const allOrders = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${managerAToken}`);
      const orderId = allOrders.body.data[0].id;

      const response = await request(app)
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${managerAToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(orderId);
      expect(response.body.data.items.length).toBeGreaterThan(0);
    });
  });

  describe('PATCH /api/orders/:id/status', () => {
    it('should allow updating order status (e.g., to COMPLETED)', async () => {
      const allOrders = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${managerAToken}`);
      const orderId = allOrders.body.data[0].id;

      const response = await request(app)
        .patch(`/api/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${managerAToken}`)
        .send({ status: 'COMPLETED' });

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('COMPLETED');
    });
  });
});
