import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BrandType, CreatorType } from '@prisma/client';

export class CompleteBrandProfileDto {
  @ApiProperty({ example: 'My Awesome Brand' })
  @IsString()
  name!: string;

  @ApiPropertyOptional({ enum: BrandType, example: BrandType.BRAND })
  @IsOptional()
  @IsEnum(BrandType)
  brandType?: BrandType;

  @ApiPropertyOptional({ example: 'We sell amazing products' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'Fashion' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'Jakarta' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'DKI Jakarta' })
  @IsOptional()
  @IsString()
  province?: string;
}

export class CompleteCreatorProfileDto {
  @ApiProperty({ example: 'John Creator' })
  @IsString()
  displayName!: string;

  @ApiPropertyOptional({ enum: CreatorType, example: CreatorType.INDIVIDUAL })
  @IsOptional()
  @IsEnum(CreatorType)
  creatorType?: CreatorType;

  @ApiPropertyOptional({ example: 'Fashion & Lifestyle Content Creator' })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiPropertyOptional({ example: 'Fashion' })
  @IsOptional()
  @IsString()
  mainNiche?: string;

  @ApiPropertyOptional({ example: 'Jakarta' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'DKI Jakarta' })
  @IsOptional()
  @IsString()
  province?: string;
}


