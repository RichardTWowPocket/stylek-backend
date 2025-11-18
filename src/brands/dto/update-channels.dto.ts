import { IsArray, ValidateNested, IsEnum, IsString, IsUrl, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { BrandChannelType } from '@prisma/client';

export class BrandChannelDto {
  @ApiProperty({ enum: BrandChannelType, example: BrandChannelType.SHOPEE })
  @IsEnum(BrandChannelType)
  type!: BrandChannelType;

  @ApiProperty({ example: 'Shopee Official Store', required: false })
  @IsOptional()
  @IsString()
  label?: string;

  @ApiProperty({ example: 'https://shopee.co.id/brand-name' })
  @IsUrl()
  url!: string;
}

export class UpdateChannelsDto {
  @ApiProperty({ type: [BrandChannelDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BrandChannelDto)
  channels!: BrandChannelDto[];
}

