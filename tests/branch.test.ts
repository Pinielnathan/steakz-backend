import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/index.js';
import { prisma } from '../src/lib/prisma.js';
import bcrypt from 'bcrypt';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

describe('Branch Management Integration Tests', () => {
  let adminToken: string;
  let cashierToken: string;
  let testBranchId: number;

  beforeAll(async () => {
    // Clean up
    await prisma.user.deleteMany();
    await prisma.branch.deleteMany();

    // Create Admin User
    const adminPassword = await bcrypt.hash('AdminPass123!', 10);
    const admin = await prisma.user.create({
      data: {
        email: 'admin@steakz.com',
        password: adminPassword,
        role: 'ADMIN'
      }
    });
    adminToken = jwt.sign({ id: admin.id, email: admin.email, role: admin.role }, JWT_SECRET);

    // Create Regular User
    const cashierPassword = await bcrypt.hash('CashierPass123!', 10);
    const cashier = await prisma.user.create({
      data: {
        email: 'cashier@steakz.com',
        password: cashierPassword,
        role: 'CASHIER_CUSTOMER'
      }
    });
    cashierToken = jwt.sign({ id: cashier.id, email: cashier.email, role: cashier.role }, JWT_SECRET);
  });

  afterAll(async () => {
    await prisma.user.deleteMany();
    await prisma.branch.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/branches', () => {
    it('should allow ADMIN to create a branch', async () => {
      const response = await request(app)
        .post('/api/branches')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'London Central',
          city: 'London'
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.title).toBe('London Central');
      
      testBranchId = response.body.data.id;
    });

    it('should deny CASHIER_CUSTOMER from creating a branch', async () => {
      const response = await request(app)
        .post('/api/branches')
        .set('Authorization', `Bearer ${cashierToken}`)
        .send({
          title: 'Forbidden Branch',
          city: 'Paris'
        });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/branches', () => {
    it('should allow ADMIN to list all branches', async () => {
      const response = await request(app)
        .get('/api/branches')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/branches/:id', () => {
    it('should allow ADMIN to get a specific branch', async () => {
      const response = await request(app)
        .get(`/api/branches/${testBranchId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(testBranchId);
    });

    it('should return 404 for non-existent branch', async () => {
      const response = await request(app)
        .get('/api/branches/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/branches/:id', () => {
    it('should allow ADMIN to update a branch', async () => {
      const response = await request(app)
        .put(`/api/branches/${testBranchId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'London West End'
        });

      expect(response.status).toBe(200);
      expect(response.body.data.title).toBe('London West End');
    });
  });

  describe('DELETE /api/branches/:id', () => {
    it('should deny non-ADMIN from deleting a branch', async () => {
      const response = await request(app)
        .delete(`/api/branches/${testBranchId}`)
        .set('Authorization', `Bearer ${cashierToken}`);

      expect(response.status).toBe(403);
    });

    it('should allow ADMIN to delete a branch', async () => {
      const response = await request(app)
        .delete(`/api/branches/${testBranchId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify deletion
      const branch = await prisma.branch.findUnique({
        where: { id: testBranchId }
      });
      expect(branch).toBeNull();
    });
  });
});
