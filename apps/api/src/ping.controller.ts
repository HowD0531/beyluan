import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('system')
@Controller()
export class PingController {
  @Get('ping')
  @ApiOperation({ summary: 'Health check（Railway healthcheckPath）' })
  ping(): string {
    return 'pong';
  }
}
