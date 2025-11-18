import { IsEnum, IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum LiveReviewAction {
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  REQUEST_REVISION = 'REQUEST_REVISION',
}

export class ReviewLiveDto {
  @ApiProperty({
    enum: LiveReviewAction,
    example: LiveReviewAction.APPROVE,
  })
  @IsEnum(LiveReviewAction)
  action!: LiveReviewAction;

  @ApiPropertyOptional({
    example: 'Content approved! Great work.',
  })
  @IsOptional()
  @IsString()
  note?: string;
}

