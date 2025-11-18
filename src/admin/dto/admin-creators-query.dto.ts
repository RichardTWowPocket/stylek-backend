import { IsOptional, IsEnum, IsInt } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { CreatorVerifyStatus } from '@prisma/client';

export class AdminCreatorsQueryDto {
  @ApiPropertyOptional({
    enum: CreatorVerifyStatus,
    example: CreatorVerifyStatus.UNVERIFIED,
  })
  @IsOptional()
  @IsEnum(CreatorVerifyStatus)
  verifyStatus?: CreatorVerifyStatus;

  @ApiPropertyOptional({ example: 1, description: 'Page number (starts from 1)' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  page?: number;

  @ApiPropertyOptional({ example: 20, description: 'Items per page' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  limit?: number;
}

