import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** 估價單欄位，依實際需要增減（記得同步改 prisma schema 與前端表單）。 */
export class CreateQuoteDto {
  @ApiProperty({ description: '商品名稱／型號' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  itemName!: string;

  @ApiProperty({ description: '詳細說明（狀況、版本、配件等）' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  description!: string;

  @ApiProperty({ minimum: 1, maximum: 999 })
  @IsInt()
  @Min(1)
  @Max(999)
  quantity!: number;

  @ApiPropertyOptional({ description: '期望價格' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9_999_999)
  expectedPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  contactPhone?: string;
}
