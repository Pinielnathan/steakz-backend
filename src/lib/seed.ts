import bcrypt from 'bcrypt';
import { prisma } from './prisma.js';

const BCRYPT_SALT_ROUNDS = 10;

export async function seedAdminUser() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@steakz.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'adminpassword';

  try {
    const hashedPassword = await bcrypt.hash(adminPassword, BCRYPT_SALT_ROUNDS);

    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {},
      create: {
        email: adminEmail,
        password: hashedPassword,
        role: 'ADMIN',
      },
    });
  } catch (error: any) {
    console.error('[SERVER] Admin setup error:', error.message);
  }
}

export async function seedDefaultBranch() {
  const branch = await prisma.branch.upsert({
    where: { id: 1 },
    update: {},
    create: { title: 'Steakz London', city: 'London' },
  });
  return branch;
}

export async function seedCoreUsers(branchId: number) {
  const users = [
    { email: 'hq1@steakz.com',     password: 'hq111',       role: 'HQ_MANAGER',      branchId: null       },
    { email: 'waiter@steakz.com',   password: 'waiter123',   role: 'WAITER',          branchId             },
    { email: 'cashier@steakz.com',  password: 'cashier123',  role: 'CASHIER_CUSTOMER', branchId            },
  ];

  for (const u of users) {
    const hashedPassword = await bcrypt.hash(u.password, BCRYPT_SALT_ROUNDS);
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { email: u.email, password: hashedPassword, role: u.role as any, branchId: u.branchId },
    });
  }
}

export async function seedMenuItems(branchId: number) {
  const items = [
    { name: 'Prawn Cocktail',        description: 'Classic king prawns in Marie Rose sauce on a bed of crisp iceberg lettuce.',                      price: 11.50, category: 'Starters' },
    { name: 'Tomahawk Ribeye',       description: '1kg of premium marbled ribeye on the bone, flame-grilled and served with garlic butter.',         price: 85.00, category: 'Mains'    },
    { name: 'Fillet Mignon',         description: '250g of our most tender cut, melt-in-the-mouth texture, served with a red wine reduction.',        price: 38.00, category: 'Mains'    },
    { name: 'Triple Cooked Chips',   description: 'Thick-cut Maris Piper potatoes cooked three times for a crispy shell and fluffy centre.',          price:  5.00, category: 'Sides'    },
    { name: 'Truffle Mac & Cheese',  description: 'Baked macaroni pasta in a rich three-cheese sauce, infused with black truffle oil.',               price:  8.50, category: 'Sides'    },
    { name: 'Sticky Toffee Pudding', description: 'Warm date sponge soaked in hot butterscotch toffee sauce, served with clotted cream.',             price:  8.50, category: 'Desserts' },
    { name: 'Malbec Reserve',        description: 'A deep, full-bodied Argentinian red wine - the ultimate pairing for any steak.',                   price:  9.50, category: 'Drinks'   },
  ];

  for (const item of items) {
    const exists = await prisma.menuItem.findFirst({
      where: { name: item.name, branchId },
    });
    if (!exists) {
      await prisma.menuItem.create({ data: { ...item, branchId } });
    }
  }
}
