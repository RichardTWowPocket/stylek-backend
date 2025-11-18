import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SuspendUserDto {
  @ApiProperty({ example: true, description: 'Suspend status' })
  @IsBoolean()
  isSuspended!: boolean;

  @ApiPropertyOptional({ example: 'Violation of terms of service' })
  @IsOptional()
  @IsString()
  reason?: string;
}

