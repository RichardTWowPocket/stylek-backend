import { IsEnum, IsString, IsOptional, IsArray, IsUrl } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SocialPlatformType } from '@prisma/client';

export class ApplyCampaignDto {
  @ApiProperty({ enum: SocialPlatformType, example: SocialPlatformType.INSTAGRAM })
  @IsEnum(SocialPlatformType)
  selectedPlatform!: SocialPlatformType;

  @ApiPropertyOptional({ example: '@johncreator' })
  @IsOptional()
  @IsString()
  selectedPlatformHandle?: string;

  @ApiPropertyOptional({
    example: 'I have experience creating fashion content and my audience matches your target demographic.',
  })
  @IsOptional()
  @IsString()
  applyNote?: string;

  @ApiPropertyOptional({
    example: [
      'https://instagram.com/p/example1',
      'https://instagram.com/p/example2',
    ],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsUrl({}, { each: true })
  sampleContentUrls?: string[];
}

