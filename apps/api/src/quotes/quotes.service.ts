import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { generateSerialNo } from '../common/utils/serial-no';
import { CreateQuoteDto } from './dto/create-quote.dto';

const QUOTE_NO_PREFIX = 'QT';

const quoteSelect = {
  id: true,
  quoteNo: true,
  status: true,
  itemName: true,
  description: true,
  quantity: true,
  expectedPrice: true,
  contactPhone: true,
  quotedPrice: true,
  createdAt: true,
} satisfies Prisma.QuoteSelect;

type QuoteRow = Prisma.QuoteGetPayload<{ select: typeof quoteSelect }>;

const serializeQuote = (quote: QuoteRow) => ({
  ...quote,
  expectedPrice: quote.expectedPrice === null ? null : Number(quote.expectedPrice),
  quotedPrice: quote.quotedPrice === null ? null : Number(quote.quotedPrice),
});

@Injectable()
export class QuotesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllByMember(memberId: string) {
    const quotes = await this.prisma.quote.findMany({
      where: { memberId },
      orderBy: { createdAt: 'desc' },
      select: quoteSelect,
    });
    return quotes.map(serializeQuote);
  }

  async create(memberId: string, dto: CreateQuoteDto) {
    const quote = await this.prisma.quote.create({
      data: {
        quoteNo: generateSerialNo(QUOTE_NO_PREFIX),
        memberId,
        itemName: dto.itemName.trim(),
        description: dto.description.trim(),
        quantity: dto.quantity,
        expectedPrice: dto.expectedPrice ?? null,
        contactPhone: dto.contactPhone?.trim() || null,
      },
      select: quoteSelect,
    });
    return serializeQuote(quote);
  }
}
