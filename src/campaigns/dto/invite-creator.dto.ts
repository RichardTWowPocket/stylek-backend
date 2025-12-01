import { IsString, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SocialPlatformType } from '@prisma/client';

export class InviteCreatorDto {
  @ApiProperty({ description: 'Creator ID to invite' })
  @IsString()
  creatorId!: string;

  @ApiProperty({ 
    enum: SocialPlatformType, 
    example: SocialPlatformType.INSTAGRAM,
    description: 'Platform to use for the campaign' 
  })
  @IsEnum(SocialPlatformType)
  selectedPlatform!: SocialPlatformType;

  @ApiPropertyOptional({ example: '@username', description: 'Platform handle (optional)' })
  @IsOptional()
  @IsString()
  selectedPlatformHandle?: string;

  @ApiPropertyOptional({ example: 'We would love to have you on board!', description: 'Optional invitation message' })
  @IsOptional()
  @IsString()
  message?: string;
}

