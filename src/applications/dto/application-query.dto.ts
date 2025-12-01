import { IsOptional, IsEnum, IsInt, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ApplicationStatus, SocialPlatformType } from '@prisma/client';

export class ApplicationQueryDto {
  @ApiPropertyOptional({
    enum: ApplicationStatus,
    example: ApplicationStatus.APPLIED,
  })
  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;

  @ApiPropertyOptional({ example: 'INSTAGRAM', enum: SocialPlatformType })
  @IsOptional()
  @IsEnum(SocialPlatformType)
  platform?: SocialPlatformType;

  @ApiPropertyOptional({ example: 'john', description: 'Search by creator name or apply note' })
  @IsOptional()
  @IsString()
  search?: string;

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

