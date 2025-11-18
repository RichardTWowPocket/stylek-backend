import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateBankDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  bankAccountName!: string;

  @ApiProperty({ example: '1234567890' })
  @IsString()
  bankAccountNumber!: string;

  @ApiProperty({ example: 'Bank BCA' })
  @IsString()
  bankName!: string;
}

