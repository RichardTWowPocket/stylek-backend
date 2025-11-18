import { IsOptional, IsEnum, IsInt } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { TopUpStatus } from '@prisma/client';

export class AdminTopUpQueryDto {
  @ApiPropertyOptional({
    enum: TopUpStatus,
    example: TopUpStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(TopUpStatus)
  status?: TopUpStatus;

  @ApiPropertyOptional({ example: 1, description: 'Page number (starts from 1)' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  page?: number;

  @ApiPropertyOptional({ example: 20, description: 'Items per page' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  limit?: number;
}

