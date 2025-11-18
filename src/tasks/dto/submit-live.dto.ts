import { IsString, IsUrl, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SubmitLiveDto {
  @ApiProperty({ example: 'https://instagram.com/p/example' })
  @IsUrl()
  livePostLink!: string;

  @ApiPropertyOptional({ example: 'https://drive.google.com/file/d/screenshot' })
  @IsOptional()
  @IsUrl()
  liveScreenshotLink?: string;
}

