import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class RejectWithdrawalDto {
  @ApiPropertyOptional({ example: 'Bank account details do not match' })
  @IsOptional()
  @IsString()
  reason?: string;
}

