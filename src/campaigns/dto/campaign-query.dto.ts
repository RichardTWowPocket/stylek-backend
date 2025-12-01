import { IsOptional, IsEnum, IsString, IsArray, IsInt } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { RewardType, DeliverableType, CampaignType, PromoType } from '@prisma/client';

export class CampaignQueryDto {
  @ApiPropertyOptional({ 
    example: 'Fashion Campaign',
    description: 'Search in campaign title and brand name'
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 'Fashion' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'Jakarta' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ example: 'Bandung' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'DKI Jakarta' })
  @IsOptional()
  @IsString()
  province?: string;

  @ApiPropertyOptional({
    enum: DeliverableType,
    example: DeliverableType.INSTAGRAM_REELS,
    description: 'Filter by required platform/deliverable type',
  })
  @IsOptional()
  @IsEnum(DeliverableType)
  platform?: DeliverableType;

  @ApiPropertyOptional({
    enum: RewardType,
    example: RewardType.FREE_PRODUCT_PLUS_FEE,
  })
  @IsOptional()
  @IsEnum(RewardType)
  rewardType?: RewardType;

  @ApiPropertyOptional({
    enum: CampaignType,
    example: CampaignType.PRODUCT_SEEDING,
  })
  @IsOptional()
  @IsEnum(CampaignType)
  campaignType?: CampaignType;

  @ApiPropertyOptional({
    enum: PromoType,
    example: PromoType.PHYSICAL_PRODUCT,
  })
  @IsOptional()
  @IsEnum(PromoType)
  promoType?: PromoType;

  @ApiPropertyOptional({ example: 1, description: 'Page number (starts from 1)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page?: number;

  @ApiPropertyOptional({ example: 20, description: 'Items per page (max 50)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number;

  @ApiPropertyOptional({ example: 20, description: 'Items per page (alias for limit, max 50)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  pageSize?: number;
}

