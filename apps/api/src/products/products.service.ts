import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const productSelect = {
  id: true,
  categoryId: true,
  name: true,
  description: true,
  price: true,
  images: true,
  stock: true,
} satisfies Prisma.ProductSelect;

type ProductRow = Prisma.ProductGetPayload<{ select: typeof productSelect }>;

const serializeProduct = (product: ProductRow) => ({
  ...product,
  price: Number(product.price),
});

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  findCategories() {
    return this.prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, name: true },
    });
  }

  async findPublished() {
    const products = await this.prisma.product.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: 'desc' },
      select: productSelect,
    });
    return products.map(serializeProduct);
  }

  async findPublishedById(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, isPublished: true },
      select: productSelect,
    });
    if (!product) {
      throw new NotFoundException('找不到商品');
    }
    return serializeProduct(product);
  }
}
