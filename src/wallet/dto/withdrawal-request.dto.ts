import { IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class WithdrawalRequestDto {
  @ApiProperty({ example: 100000, description: 'Amount in Rupiah (minimum 50000)' })
  @IsInt()
  @Min(50000) // Minimum withdrawal amount
  amount!: number;
}

