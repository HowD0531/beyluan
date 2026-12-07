import { Module } from '@nestjs/common';
import { LiffAuthModule } from '../common/liff-auth/liff-auth.module';
import { QuotesController } from './quotes.controller';
import { QuotesService } from './quotes.service';

@Module({
  imports: [LiffAuthModule],
  controllers: [QuotesController],
  providers: [QuotesService],
})
export class QuotesModule {}
