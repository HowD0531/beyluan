import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { LiffJwtGuard } from '../common/liff-auth/liff-jwt.guard';
import { LiffIdentity } from '../common/liff-auth/liff-auth.types';
import { CurrentLiffUser } from '../common/liff-auth/liff-user.decorator';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { QuotesService } from './quotes.service';

@ApiTags('quotes')
@ApiBearerAuth()
@UseGuards(LiffJwtGuard)
@Controller('members/me/quotes')
export class QuotesController {
  constructor(private readonly quotesService: QuotesService) {}

  @Get()
  @ApiOperation({ summary: 'List quote requests of the authenticated member (LIFF)' })
  findAll(@CurrentLiffUser() liffUser: LiffIdentity) {
    return this.quotesService.findAllByMember(liffUser.memberId);
  }

  @Post()
  @ApiOperation({
    summary: 'Submit a quote request (LIFF)',
    description: '前端建立成功後，再用 liff.sendMessages 把估價單傳到 LINE 聊天室。',
  })
  create(@CurrentLiffUser() liffUser: LiffIdentity, @Body() dto: CreateQuoteDto) {
    return this.quotesService.create(liffUser.memberId, dto);
  }
}
