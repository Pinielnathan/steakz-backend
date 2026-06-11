import { prisma } from '../lib/prisma.js';

export class BranchService {
  /**
   * Create a new branch
   */
  async create(data: { title: string; city: string }) {
    return prisma.branch.create({
      data
    });
  }

  /**
   * List all branches
   */
  async getAll() {
    return prisma.branch.findMany({
      orderBy: { createdAt: 'desc' }
    });
  }

  /**
   * Get a single branch by ID
   */
  async getById(id: number) {
    const branch = await prisma.branch.findUnique({
      where: { id }
    });

    if (!branch) {
      throw new Error('Branch not found');
    }

    return branch;
  }

  /**
   * Update a branch
   */
  async update(id: number, data: { title?: string; city?: string }) {
    // Check if exists
    await this.getById(id);

    return prisma.branch.update({
      where: { id },
      data
    });
  }

  /**
   * Delete a branch
   */
  async delete(id: number) {
    // Check if exists
    await this.getById(id);

    return prisma.branch.delete({
      where: { id }
    });
  }
}

export const branchService = new BranchService();
