import { IsOptional, IsEnum, IsString, IsArray } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { RewardType, DeliverableType, CampaignType, PromoType } from '@prisma/client';

export class CampaignQueryDto {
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
  @Transform(({ value }) => parseInt(value))
  page?: number;

  @ApiPropertyOptional({ example: 20, description: 'Items per page (max 50)' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  limit?: number;
}

