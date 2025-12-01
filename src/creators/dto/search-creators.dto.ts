import { IsOptional, IsString, IsEnum, IsInt, IsArray } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { SocialPlatformType } from '@prisma/client';

export class SearchCreatorsDto {
  @ApiPropertyOptional({ example: 'fashion', description: 'Search by name, niche, or bio' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 'Fashion', description: 'Filter by main niche' })
  @IsOptional()
  @IsString()
  mainNiche?: string;

  @ApiPropertyOptional({ 
    enum: SocialPlatformType, 
    example: SocialPlatformType.INSTAGRAM,
    description: 'Filter by platform type' 
  })
  @IsOptional()
  @IsEnum(SocialPlatformType)
  platform?: SocialPlatformType;

  @ApiPropertyOptional({ example: 'Jakarta', description: 'Filter by city' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'DKI Jakarta', description: 'Filter by province' })
  @IsOptional()
  @IsString()
  province?: string;

  @ApiPropertyOptional({ example: 1, description: 'Page number (starts from 1)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page?: number;

  @ApiPropertyOptional({ example: 20, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number;

  @ApiPropertyOptional({ example: 20, description: 'Items per page (alias for limit)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  pageSize?: number;
}




