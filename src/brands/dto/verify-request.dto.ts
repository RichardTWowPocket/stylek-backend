import { IsString, IsUrl, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class VerifyRequestDto {
  @ApiProperty({ example: 'https://example.com/verification-doc.pdf' })
  @IsUrl()
  documentUrl!: string;

  @ApiPropertyOptional({ example: 'Additional notes for verification' })
  @IsOptional()
  @IsString()
  notes?: string;
}

