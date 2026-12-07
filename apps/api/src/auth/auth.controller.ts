import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { CreateLiffSessionDto, LiffSessionResponseDto } from './dto/liff-session.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('liff/session')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Exchange a LINE ID token for a LIFF access token' })
  @ApiOkResponse({ type: LiffSessionResponseDto })
  createLiffSession(@Body() dto: CreateLiffSessionDto): Promise<LiffSessionResponseDto> {
    return this.authService.createLiffSession(dto.idToken);
  }
}
