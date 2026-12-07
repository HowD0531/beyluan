import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LiffJwtGuard } from '../common/liff-auth/liff-jwt.guard';
import { LiffIdentity } from '../common/liff-auth/liff-auth.types';
import { CurrentLiffUser } from '../common/liff-auth/liff-user.decorator';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(LiffJwtGuard)
@Controller('members/me/orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'List orders of the authenticated member (LIFF)' })
  findAll(@CurrentLiffUser() liffUser: LiffIdentity) {
    return this.ordersService.findAllByMember(liffUser.memberId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order detail of the authenticated member (LIFF)' })
  findOne(@CurrentLiffUser() liffUser: LiffIdentity, @Param('id') id: string) {
    return this.ordersService.findOneByMember(liffUser.memberId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Place an order (LIFF checkout)' })
  create(@CurrentLiffUser() liffUser: LiffIdentity, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(liffUser.memberId, dto);
  }
}
