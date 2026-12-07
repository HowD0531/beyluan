import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateLiffSessionDto {
  @ApiProperty({ description: 'Raw LINE ID token returned by LIFF' })
  @IsString()
  @IsNotEmpty()
  idToken!: string;
}

export class LiffSessionMemberDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  lineUid!: string;

  @ApiProperty()
  displayName!: string;

  @ApiProperty({ nullable: true, type: String })
  pictureUrl!: string | null;
}

export class LiffSessionResponseDto {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty({ format: 'date-time' })
  expiresAt!: string;

  @ApiProperty({ type: LiffSessionMemberDto })
  member!: LiffSessionMemberDto;
}
