import { IsArray, ValidateNested, IsEnum, IsString, IsUrl, IsInt, IsOptional, IsBoolean, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SocialPlatformType } from '@prisma/client';

export class CreatorPlatformDto {
  @ApiProperty({ enum: SocialPlatformType, example: SocialPlatformType.INSTAGRAM })
  @IsEnum(SocialPlatformType)
  platformType!: SocialPlatformType;

  @ApiProperty({ example: '@johncreator' })
  @IsString()
  handle!: string;

  @ApiProperty({ example: 'https://instagram.com/johncreator' })
  @IsUrl()
  profileUrl!: string;

  @ApiProperty({ example: 50000 })
  @IsInt()
  @Min(0)
  followers!: number;

  @ApiPropertyOptional({ example: 10000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  avgViews?: number;

  @ApiPropertyOptional({ example: 500 })
  @IsOptional()
  @IsInt()
  @Min(0)
  avgLikes?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class UpdatePlatformsDto {
  @ApiProperty({ type: [CreatorPlatformDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatorPlatformDto)
  platforms!: CreatorPlatformDto[];
}

