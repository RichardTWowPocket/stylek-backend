import { IsInt, IsUrl, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TopUpRequestDto {
  @ApiProperty({ example: 1000000, description: 'Amount in Rupiah' })
  @IsInt()
  @Min(1)
  amount!: number;

  @ApiPropertyOptional({ example: 'https://example.com/proof.jpg' })
  @IsUrl()
  proofImageUrl?: string;
}

