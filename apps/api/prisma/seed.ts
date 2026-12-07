import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const categories = ['陀螺', '發射器', '對戰盤', '周邊配件'];

const products = [
  { category: '陀螺', name: '範例商品｜陀螺入門組', price: 590, stock: 10, label: 'Starter' },
  { category: '陀螺', name: '範例商品｜強化陀螺', price: 450, stock: 5, label: 'Booster' },
  { category: '發射器', name: '範例商品｜標準發射器', price: 350, stock: null, label: 'Launcher' },
  { category: '對戰盤', name: '範例商品｜標準對戰盤', price: 1290, stock: 3, label: 'Stadium' },
  { category: '周邊配件', name: '範例商品｜收納盒', price: 399, stock: 0, label: 'Case' },
];

async function main() {
  const categoryIds = new Map<string, string>();
  for (const [index, name] of categories.entries()) {
    const category = await prisma.category.upsert({
      where: { name },
      create: { name, sortOrder: index },
      update: {},
    });
    categoryIds.set(name, category.id);
  }

  if ((await prisma.product.count()) > 0) {
    console.log('已有商品資料，略過商品 seed');
    return;
  }

  for (const product of products) {
    await prisma.product.create({
      data: {
        categoryId: categoryIds.get(product.category),
        name: product.name,
        description: '這是範例商品，請到資料庫修改成實際商品內容。',
        price: product.price,
        stock: product.stock,
        images: [`https://placehold.co/600x600/png?text=${encodeURIComponent(product.label)}`],
        isPublished: true,
      },
    });
  }
  console.log(`已建立 ${products.length} 筆範例商品`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
