import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class RejectTopUpDto {
  @ApiPropertyOptional({ example: 'Proof of payment is unclear' })
  @IsOptional()
  @IsString()
  reason?: string;
}

