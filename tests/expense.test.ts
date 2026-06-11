import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/index.js';
import { prisma } from '../src/lib/prisma.js';
import bcrypt from 'bcrypt';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

describe('Expense Management Integration Tests', () => {
  let branchAId: number;
  let branchBId: number;
  let managerAToken: string;
  let managerBToken: string;
  let hqManagerToken: string;
  let waiterAToken: string;

  beforeAll(async () => {
    // Clean up
    await prisma.expense.deleteMany();
    await prisma.user.deleteMany();
    await prisma.branch.deleteMany();

    // Setup Branches
    const branchA = await prisma.branch.create({ data: { title: 'Branch A', city: 'London' } });
    const branchB = await prisma.branch.create({ data: { title: 'Branch B', city: 'Manchester' } });
    branchAId = branchA.id;
    branchBId = branchB.id;

    const password = await bcrypt.hash('Password123!', 10);

    // Setup Users
    const managerA = await prisma.user.create({
      data: { email: 'managerA@steakz.com', password, role: 'BRANCH_MANAGER', branchId: branchAId }
    });
    const managerB = await prisma.user.create({
      data: { email: 'managerB@steakz.com', password, role: 'BRANCH_MANAGER', branchId: branchBId }
    });
    const hqManager = await prisma.user.create({
      data: { email: 'hq@steakz.com', password, role: 'HQ_MANAGER' }
    });
    const waiterA = await prisma.user.create({
      data: { email: 'waiterA@steakz.com', password, role: 'WAITER', branchId: branchAId }
    });

    // Generate Tokens
    managerAToken = jwt.sign({ id: managerA.id, email: managerA.email, role: managerA.role, branchId: branchAId }, JWT_SECRET);
    managerBToken = jwt.sign({ id: managerB.id, email: managerB.email, role: managerB.role, branchId: branchBId }, JWT_SECRET);
    hqManagerToken = jwt.sign({ id: hqManager.id, email: hqManager.email, role: hqManager.role }, JWT_SECRET);
    waiterAToken = jwt.sign({ id: waiterA.id, email: waiterA.email, role: waiterA.role, branchId: branchAId }, JWT_SECRET);
  });

  afterAll(async () => {
    await prisma.expense.deleteMany();
    await prisma.user.deleteMany();
    await prisma.branch.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/expenses', () => {
    it('should allow a waiter to submit an expense for their branch', async () => {
      const response = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${waiterAToken}`)
        .send({
          amount: 50.00,
          description: 'Cleaning supplies'
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.branchId).toBe(branchAId);
    });
  });

  describe('GET /api/expenses (Multi-tenancy)', () => {
    it('should restrict BRANCH_MANAGER to only see expenses from their branch', async () => {
      // Create expense in Branch B
      await prisma.expense.create({
        data: {
          amount: 75.00,
          description: 'Manchester repair',
          branchId: branchBId,
          userId: (await prisma.user.findUnique({ where: { email: 'managerB@steakz.com' } }))!.id
        }
      });

      const response = await request(app)
        .get('/api/expenses')
        .set('Authorization', `Bearer ${managerAToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.every((e: any) => e.branchId === branchAId)).toBe(true);
      // Should not contain the branch B expense
      expect(response.body.data.find((e: any) => e.description === 'Manchester repair')).toBeUndefined();
    });

    it('should allow HQ_MANAGER to see expenses across all branches', async () => {
      const response = await request(app)
        .get('/api/expenses')
        .set('Authorization', `Bearer ${hqManagerToken}`);

      expect(response.status).toBe(200);
      const descriptions = response.body.data.map((e: any) => e.description);
      expect(descriptions).toContain('Cleaning supplies');
      expect(descriptions).toContain('Manchester repair');
    });
  });

  describe('PATCH /api/expenses/:id/status', () => {
    it('should allow BRANCH_MANAGER to approve local expense < £100', async () => {
      const expense = await prisma.expense.findFirst({ where: { description: 'Cleaning supplies' } });
      
      const response = await request(app)
        .patch(`/api/expenses/${expense!.id}/status`)
        .set('Authorization', `Bearer ${managerAToken}`)
        .send({ status: 'APPROVED' });

      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('APPROVED');
    });

    it('should deny BRANCH_MANAGER from approving expense from another branch', async () => {
      const expense = await prisma.expense.findFirst({ where: { description: 'Manchester repair' } });

      const response = await request(app)
        .patch(`/api/expenses/${expense!.id}/status`)
        .set('Authorization', `Bearer ${managerAToken}`)
        .send({ status: 'APPROVED' });

      expect(response.status).toBe(403);
    });

    it('should deny BRANCH_MANAGER from approving local expense > £100 (Escalation rule)', async () => {
        const largeExpense = await prisma.expense.create({
            data: {
              amount: 150.00,
              description: 'Expensive machinery',
              branchId: branchAId,
              userId: (await prisma.user.findUnique({ where: { email: 'waiterA@steakz.com' } }))!.id
            }
        });

        const response = await request(app)
          .patch(`/api/expenses/${largeExpense.id}/status`)
          .set('Authorization', `Bearer ${managerAToken}`)
          .send({ status: 'APPROVED' });
  
        expect(response.status).toBe(403);
        expect(response.body.error).toContain('escalated');
    });

    it('should allow HQ_MANAGER to approve expense > £100', async () => {
        const largeExpense = await prisma.expense.findFirst({ where: { description: 'Expensive machinery' } });

        const response = await request(app)
          .patch(`/api/expenses/${largeExpense!.id}/status`)
          .set('Authorization', `Bearer ${hqManagerToken}`)
          .send({ status: 'APPROVED' });
  
        expect(response.status).toBe(200);
        expect(response.body.data.status).toBe('APPROVED');
    });
  });
});
