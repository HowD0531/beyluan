import { JwtModule } from '@nestjs/jwt';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LiffJwtGuard } from './liff-jwt.guard';
import { LiffAuthService } from './liff-auth.service';

@Module({
  imports: [ConfigModule, JwtModule.register({})],
  providers: [LiffAuthService, LiffJwtGuard],
  // @UseGuards resolves constructor dependencies in the consuming feature module.
  exports: [JwtModule, LiffAuthService, LiffJwtGuard],
})
export class LiffAuthModule {}
