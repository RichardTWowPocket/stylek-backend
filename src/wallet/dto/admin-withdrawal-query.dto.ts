import { IsOptional, IsEnum, IsInt } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { WithdrawalStatus } from '@prisma/client';

export class AdminWithdrawalQueryDto {
  @ApiPropertyOptional({
    enum: WithdrawalStatus,
    example: WithdrawalStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(WithdrawalStatus)
  status?: WithdrawalStatus;

  @ApiPropertyOptional({ example: 1, description: 'Page number (starts from 1)' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  page?: number;

  @ApiPropertyOptional({ example: 20, description: 'Items per page' })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  limit?: number;
}

