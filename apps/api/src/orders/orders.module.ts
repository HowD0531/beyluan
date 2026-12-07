import { Module } from '@nestjs/common';
import { LiffAuthModule } from '../common/liff-auth/liff-auth.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [LiffAuthModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
