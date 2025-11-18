import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BrandVerifyStatus } from '@prisma/client';

export class VerifyBrandDto {
  @ApiProperty({
    enum: BrandVerifyStatus,
    example: BrandVerifyStatus.VERIFIED,
  })
  @IsEnum(BrandVerifyStatus)
  verifyStatus!: BrandVerifyStatus;

  @ApiPropertyOptional({ example: 'Brand verification documents are incomplete' })
  @IsOptional()
  @IsString()
  rejectReason?: string;
}

