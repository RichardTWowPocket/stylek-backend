import { IsOptional, IsEnum, IsInt } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { BrandVerifyStatus } from '@prisma/client';

export class AdminBrandsQueryDto {
  @ApiPropertyOptional({
    enum: BrandVerifyStatus,
    example: BrandVerifyStatus.UNVERIFIED,
  })
  @IsOptional()
  @IsEnum(BrandVerifyStatus)
  verifyStatus?: BrandVerifyStatus;

  @ApiPropertyOptional({ example: 1, description: 'Page number (starts from 1)' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  page?: number;

  @ApiPropertyOptional({ example: 20, description: 'Items per page' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  limit?: number;
}

