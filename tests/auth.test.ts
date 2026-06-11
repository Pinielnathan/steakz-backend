import request from 'supertest';
import app from '../src/index.js';
import { prisma } from '../src/lib/prisma.js';
import { seedAdminUser } from '../src/lib/seed.js';

describe('Auth Integration Tests', () => {
  const testUser = {
    email: 'test@example.com',
    password: 'Password123!',
  };

  // Clean up database before and after tests
  beforeAll(async () => {
    // Delete non-admin users
    await prisma.user.deleteMany({
      where: {
        email: { not: process.env.ADMIN_EMAIL || 'admin@steakz.com' }
      }
    });
    // Ensure admin user exists
    await seedAdminUser();
  });

  afterAll(async () => {
    // Delete only test users, keep admin
    await prisma.user.deleteMany({
      where: {
        email: { not: process.env.ADMIN_EMAIL || 'admin@steakz.com' }
      }
    });
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('should successfully register a new user', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send(testUser);

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        success: true,
        data: expect.objectContaining({
          id: expect.any(String),
          email: testUser.email,
          role: 'CASHIER_CUSTOMER'
        })
      });

      const user = await prisma.user.findUnique({
        where: { email: testUser.email }
      });
      expect(user).not.toBeNull();
    });

    it('should fail to register a user with an existing email', async () => {
      // testUser is already registered from the previous test
      const response = await request(app)
        .post('/api/auth/register')
        .send(testUser);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });
  });

  describe('POST /api/auth/login', () => {
    it('should successfully login an existing user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(expect.objectContaining({
        token: expect.any(String),
        user: expect.objectContaining({
          id: expect.any(String),
          email: testUser.email
        })
      }));
    });

    it('should fail to login with incorrect password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'wrong-password'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });

    it('should fail to login with non-existent email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'any-password'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
    });

    it('should successfully login the admin user with env credentials', async () => {
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@steakz.com';
      const adminPassword = process.env.ADMIN_PASSWORD || 'adminpassword';

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: adminEmail,
          password: adminPassword
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(expect.objectContaining({
        token: expect.any(String),
        user: expect.objectContaining({
          id: expect.any(String),
          email: adminEmail,
          role: 'ADMIN'
        })
      }));
    });
  });
});
