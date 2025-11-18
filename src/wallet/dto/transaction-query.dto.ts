import { IsOptional, IsEnum, IsInt } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { BrandWalletTransactionType, CreatorWalletTransactionType } from '@prisma/client';

export class BrandTransactionQueryDto {
  @ApiPropertyOptional({
    enum: BrandWalletTransactionType,
    example: BrandWalletTransactionType.TOP_UP,
  })
  @IsOptional()
  @IsEnum(BrandWalletTransactionType)
  type?: BrandWalletTransactionType;

  @ApiPropertyOptional({ example: 1, description: 'Page number (starts from 1)' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  page?: number;

  @ApiPropertyOptional({ example: 20, description: 'Items per page' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  limit?: number;
}

export class CreatorTransactionQueryDto {
  @ApiPropertyOptional({
    enum: CreatorWalletTransactionType,
    example: CreatorWalletTransactionType.CAMPAIGN_REWARD,
  })
  @IsOptional()
  @IsEnum(CreatorWalletTransactionType)
  type?: CreatorWalletTransactionType;

  @ApiPropertyOptional({ example: 1, description: 'Page number (starts from 1)' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  page?: number;

  @ApiPropertyOptional({ example: 20, description: 'Items per page' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  limit?: number;
}

