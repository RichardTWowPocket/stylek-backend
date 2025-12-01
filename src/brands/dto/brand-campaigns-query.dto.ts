import { IsOptional, IsEnum, IsString, IsInt } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { CampaignStatus } from '@prisma/client';

export class BrandCampaignsQueryDto {
  @ApiPropertyOptional({
    enum: CampaignStatus,
    example: CampaignStatus.DRAFT,
    description: 'Filter by campaign status',
  })
  @IsOptional()
  @IsEnum(CampaignStatus)
  status?: CampaignStatus;

  @ApiPropertyOptional({ example: 'summer', description: 'Search in campaign title or product name' })
  @IsOptional()
  @IsString()
  search?: string;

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




