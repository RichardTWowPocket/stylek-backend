import {
  IsString,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsUrl,
  IsDateString,
  IsBoolean,
  Min,
  ArrayMinSize,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  CampaignGoal,
  CampaignType,
  PromoType,
  RewardType,
  DeliverableType,
} from '@prisma/client';
import { CampaignDeliverableDto } from './create-campaign.dto';

export class UpdateCampaignDto {
  @ApiPropertyOptional({ example: 'Summer Fashion Collection Campaign' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    enum: CampaignGoal,
    isArray: true,
    example: [CampaignGoal.BRAND_AWARENESS, CampaignGoal.SOCIAL_CONTENT],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(CampaignGoal, { each: true })
  goals?: CampaignGoal[];

  @ApiPropertyOptional({ enum: CampaignType, example: CampaignType.PRODUCT_SEEDING })
  @IsOptional()
  @IsEnum(CampaignType)
  campaignType?: CampaignType;

  @ApiPropertyOptional({ enum: PromoType, example: PromoType.PHYSICAL_PRODUCT })
  @IsOptional()
  @IsEnum(PromoType)
  promoType?: PromoType;

  @ApiPropertyOptional({ example: 'Summer Dress Collection' })
  @IsOptional()
  @IsString()
  productName?: string;

  @ApiPropertyOptional({
    example: ['https://example.com/product1.jpg', 'https://example.com/product2.jpg'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsUrl({}, { each: true })
  productImages?: string[];

  @ApiPropertyOptional({ example: 'https://shopee.co.id/product-link' })
  @IsOptional()
  @IsUrl()
  productLink?: string;

  @ApiPropertyOptional({ example: 299000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  normalPrice?: number;

  @ApiPropertyOptional({ enum: RewardType, example: RewardType.FREE_PRODUCT_PLUS_FEE })
  @IsOptional()
  @IsEnum(RewardType)
  rewardType?: RewardType;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  feePerCreator?: number;

  @ApiPropertyOptional({ example: 150000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  estimatedProductValue?: number;

  @ApiPropertyOptional({ example: 10, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  slots?: number;

  @ApiPropertyOptional({
    example: ['Jakarta', 'Bandung', 'Surabaya'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  eligibleRegions?: string[];

  @ApiPropertyOptional({ example: '2024-06-01T00:00:00Z' })
  @IsOptional()
  @IsDateString()
  applyStartDate?: string;

  @ApiPropertyOptional({ example: '2024-06-15T23:59:59Z' })
  @IsOptional()
  @IsDateString()
  applyEndDate?: string;

  @ApiPropertyOptional({ example: '2024-06-20T00:00:00Z' })
  @IsOptional()
  @IsDateString()
  announcementDate?: string;

  @ApiPropertyOptional({ example: '2024-07-01T23:59:59Z' })
  @IsOptional()
  @IsDateString()
  postDeadline?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  requirePreApproval?: boolean;

  @ApiPropertyOptional({ example: 'https://example.com/brief.pdf' })
  @IsOptional()
  @IsUrl()
  briefAttachmentUrl?: string;

  @ApiPropertyOptional({ type: [CampaignDeliverableDto] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CampaignDeliverableDto)
  deliverables?: CampaignDeliverableDto[];
}

