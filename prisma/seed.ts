import { prisma } from '../src/lib/prisma.js';
import { seedAdminUser, seedDefaultBranch, seedCoreUsers, seedMenuItems } from '../src/lib/seed.js';

async function main() {
  console.log('Seeding database...');

  await seedAdminUser();
  console.log('  [✓] Admin user');

  const branch = await seedDefaultBranch();
  console.log(`  [✓] Branch "${branch.title}" (ID: ${branch.id})`);

  await seedCoreUsers(branch.id);
  console.log('  [✓] Core users (waiter, cashier)');

  await seedMenuItems(branch.id);
  console.log('  [✓] Menu items');

  console.log('Seeding complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
