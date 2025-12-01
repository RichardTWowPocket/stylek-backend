import { ApiProperty } from '@nestjs/swagger';
import { UserRole, BrandVerifyStatus, CreatorVerifyStatus } from '@prisma/client';

export class MeResponseDto {
  @ApiProperty({ example: 'clx1234567890' })
  id!: string;

  @ApiProperty({ example: 'john@example.com', nullable: true })
  email!: string | null;

  @ApiProperty({ example: 'John Doe', nullable: true })
  name!: string | null;

  @ApiProperty({ enum: UserRole, example: UserRole.BRAND })
  role!: UserRole;

  @ApiProperty({ example: 'https://example.com/avatar.jpg', nullable: true })
  image!: string | null;

  @ApiProperty({ example: '+628123456789', nullable: true })
  phoneNumber!: string | null;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', nullable: true })
  emailVerified!: Date | null;

  @ApiProperty({ example: false })
  isSuspended!: boolean;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  updatedAt!: Date;

  @ApiProperty({ example: false })
  hasBrand!: boolean;

  @ApiProperty({ example: false })
  hasCreator!: boolean;

  @ApiProperty({ example: 0, description: '1 if profile exists, 0 if not' })
  hasProfile!: 0 | 1;

  @ApiProperty({ nullable: true, required: false })
  brand?: {
    id: string;
    name: string;
    verifyStatus: BrandVerifyStatus;
  } | null;

  @ApiProperty({ nullable: true, required: false })
  creator?: {
    id: string;
    displayName: string;
    verifyStatus: CreatorVerifyStatus;
  } | null;
}

