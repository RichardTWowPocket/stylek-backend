import { IsString, IsUrl } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SubmitDraftDto {
  @ApiProperty({ example: 'https://drive.google.com/file/d/example' })
  @IsUrl()
  draftAssetLink!: string;

  @ApiProperty({ example: 'Check out this amazing product! #stylek @brandname' })
  @IsString()
  draftCaption!: string;
}

