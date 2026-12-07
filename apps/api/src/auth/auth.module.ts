import { Module } from '@nestjs/common';
import { LiffAuthModule } from '../common/liff-auth/liff-auth.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [LiffAuthModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
