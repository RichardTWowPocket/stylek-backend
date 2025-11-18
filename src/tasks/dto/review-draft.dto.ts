import { IsEnum, IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum DraftReviewAction {
  APPROVE = 'APPROVE',
  REQUEST_REVISION = 'REQUEST_REVISION',
}

export class ReviewDraftDto {
  @ApiProperty({
    enum: DraftReviewAction,
    example: DraftReviewAction.APPROVE,
  })
  @IsEnum(DraftReviewAction)
  action!: DraftReviewAction;

  @ApiPropertyOptional({
    example: 'Great content! Please proceed with posting.',
  })
  @IsOptional()
  @IsString()
  note?: string;
}

