import { IsString, IsOptional, IsEnum, IsUrl, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreatorType, AgeRange } from '@prisma/client';

export class UpdateCreatorDto {
  @ApiPropertyOptional({ example: 'John Creator' })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiPropertyOptional({ enum: CreatorType, example: CreatorType.INDIVIDUAL })
  @IsOptional()
  @IsEnum(CreatorType)
  creatorType?: CreatorType;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.jpg' })
  @IsOptional()
  @IsUrl()
  avatarUrl?: string;

  @ApiPropertyOptional({ example: 'Fashion & Lifestyle Content Creator' })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiPropertyOptional({ example: 'Fashion' })
  @IsOptional()
  @IsString()
  mainNiche?: string;

  @ApiPropertyOptional({ example: ['Beauty', 'Lifestyle'], type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  additionalNiches?: string[];

  @ApiPropertyOptional({ example: 'Jakarta' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'DKI Jakarta' })
  @IsOptional()
  @IsString()
  province?: string;

  @ApiPropertyOptional({ example: 'Male' })
  @IsOptional()
  @IsString()
  gender?: string;

  @ApiPropertyOptional({ enum: AgeRange, example: AgeRange.AGE_25_34 })
  @IsOptional()
  @IsEnum(AgeRange)
  ageRange?: AgeRange;
}

