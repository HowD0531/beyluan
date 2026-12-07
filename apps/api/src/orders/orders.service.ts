import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DeliveryType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { generateSerialNo } from '../common/utils/serial-no';
import { CreateOrderDto } from './dto/create-order.dto';

const ORDER_NO_PREFIX = 'BL';

const orderSelect = {
  id: true,
  orderNo: true,
  status: true,
  deliveryType: true,
  recipientName: true,
  recipientPhone: true,
  deliveryAddress: true,
  remark: true,
  subtotal: true,
  totalAmount: true,
  createdAt: true,
  items: {
    orderBy: { id: 'asc' },
    select: {
      id: true,
      productId: true,
      productName: true,
      unitPrice: true,
      quantity: true,
      subtotal: true,
    },
  },
} satisfies Prisma.OrderSelect;

type OrderRow = Prisma.OrderGetPayload<{ select: typeof orderSelect }>;

const serializeOrder = (order: OrderRow) => ({
  ...order,
  subtotal: Number(order.subtotal),
  totalAmount: Number(order.totalAmount),
  items: order.items.map((item) => ({
    ...item,
    unitPrice: Number(item.unitPrice),
    subtotal: Number(item.subtotal),
  })),
});

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllByMember(memberId: string) {
    const orders = await this.prisma.order.findMany({
      where: { memberId },
      orderBy: { createdAt: 'desc' },
      select: orderSelect,
    });
    return orders.map(serializeOrder);
  }

  async findOneByMember(memberId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, memberId },
      select: orderSelect,
    });
    if (!order) {
      throw new NotFoundException('找不到訂單');
    }
    return serializeOrder(order);
  }

  async create(memberId: string, dto: CreateOrderDto) {
    // 同一商品出現多次時合併數量，保留購物車順序
    const quantities = new Map<string, number>();
    for (const item of dto.items) {
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }
    const productIds = [...quantities.keys()];

    const order = await this.prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, isPublished: true },
        select: { id: true, name: true, price: true, stock: true },
      });
      if (products.length !== productIds.length) {
        throw new BadRequestException('部分商品已下架或不存在，請重新整理購物車');
      }
      const productById = new Map(products.map((product) => [product.id, product]));

      const items = productIds.map((productId) => {
        const product = productById.get(productId)!;
        const quantity = quantities.get(productId)!;
        return {
          productId,
          productName: product.name,
          unitPrice: product.price,
          quantity,
          subtotal: product.price.mul(quantity),
        };
      });

      // 條件式扣庫存：stock >= quantity 才扣，避免併發下單超賣；stock 為 null 代表不追蹤
      for (const item of items) {
        if (productById.get(item.productId)!.stock === null) continue;
        const { count } = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (count === 0) {
          throw new BadRequestException(`「${item.productName}」庫存不足`);
        }
      }

      const subtotal = items.reduce(
        (sum, item) => sum.add(item.subtotal),
        new Prisma.Decimal(0),
      );

      return tx.order.create({
        data: {
          orderNo: generateSerialNo(ORDER_NO_PREFIX),
          memberId,
          deliveryType: dto.deliveryType,
          recipientName: dto.recipientName.trim(),
          recipientPhone: dto.recipientPhone.trim(),
          deliveryAddress:
            dto.deliveryType === DeliveryType.DELIVERY ? dto.deliveryAddress?.trim() : null,
          remark: dto.remark?.trim() || null,
          subtotal,
          totalAmount: subtotal,
          items: { create: items },
        },
        select: orderSelect,
      });
    });

    return serializeOrder(order);
  }
}
