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
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CampaignGoal,
  CampaignType,
  PromoType,
  RewardType,
  DeliverableType,
} from '@prisma/client';

export class CampaignDeliverableDto {
  @ApiProperty({ enum: DeliverableType, example: DeliverableType.INSTAGRAM_REELS })
  @IsEnum(DeliverableType)
  deliverableType!: DeliverableType;

  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiPropertyOptional({ example: 'Create engaging content showcasing the product features' })
  @IsOptional()
  @IsString()
  captionGuideline?: string;

  @ApiPropertyOptional({ example: ['#stylek', '#fashion'], type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredHashtags?: string[];

  @ApiPropertyOptional({ example: ['@brandname'], type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requiredMentions?: string[];

  @ApiPropertyOptional({ example: 'PROMO123' })
  @IsOptional()
  @IsString()
  promoCodeOrLink?: string;
}

export class CreateCampaignDto {
  @ApiProperty({ example: 'Summer Fashion Collection Campaign' })
  @IsString()
  title!: string;

  @ApiProperty({
    enum: CampaignGoal,
    isArray: true,
    example: [CampaignGoal.BRAND_AWARENESS, CampaignGoal.SOCIAL_CONTENT],
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(CampaignGoal, { each: true })
  goals!: CampaignGoal[];

  @ApiProperty({ enum: CampaignType, example: CampaignType.PRODUCT_SEEDING })
  @IsEnum(CampaignType)
  campaignType!: CampaignType;

  @ApiProperty({ enum: PromoType, example: PromoType.PHYSICAL_PRODUCT })
  @IsEnum(PromoType)
  promoType!: PromoType;

  @ApiProperty({ example: 'Summer Dress Collection' })
  @IsString()
  productName!: string;

  @ApiProperty({
    example: ['https://example.com/product1.jpg', 'https://example.com/product2.jpg'],
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsUrl({}, { each: true })
  productImages!: string[];

  @ApiPropertyOptional({ example: 'https://shopee.co.id/product-link' })
  @IsOptional()
  @IsUrl()
  productLink?: string;

  @ApiPropertyOptional({ example: 299000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  normalPrice?: number;

  @ApiProperty({ enum: RewardType, example: RewardType.FREE_PRODUCT_PLUS_FEE })
  @IsEnum(RewardType)
  rewardType!: RewardType;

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

  @ApiProperty({ example: 10, minimum: 1 })
  @IsInt()
  @Min(1)
  slots!: number;

  @ApiProperty({
    example: ['Jakarta', 'Bandung', 'Surabaya'],
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  eligibleRegions!: string[];

  @ApiProperty({ example: '2024-06-01T00:00:00Z' })
  @IsDateString()
  applyStartDate!: string;

  @ApiProperty({ example: '2024-06-15T23:59:59Z' })
  @IsDateString()
  applyEndDate!: string;

  @ApiPropertyOptional({ example: '2024-06-20T00:00:00Z' })
  @IsOptional()
  @IsDateString()
  announcementDate?: string;

  @ApiProperty({ example: '2024-07-01T23:59:59Z' })
  @IsDateString()
  postDeadline!: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  requirePreApproval?: boolean;

  @ApiPropertyOptional({ example: 'https://example.com/brief.pdf' })
  @IsOptional()
  @IsUrl()
  briefAttachmentUrl?: string;

  @ApiProperty({ type: [CampaignDeliverableDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CampaignDeliverableDto)
  deliverables!: CampaignDeliverableDto[];
}

