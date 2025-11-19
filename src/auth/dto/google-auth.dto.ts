import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEmail, IsOptional, IsEnum } from 'class-validator';
import { UserRole } from '@prisma/client';

export class GoogleAuthDto {
  @ApiProperty({ description: 'Google OAuth access token' })
  @IsString()
  accessToken!: string;

  @ApiProperty({ description: 'Google OAuth ID token', required: false })
  @IsString()
  @IsOptional()
  idToken?: string;

  @ApiProperty({ description: 'User email from Google' })
  @IsEmail()
  email!: string;

  @ApiProperty({ description: 'User name from Google', required: false })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ description: 'User image URL from Google', required: false })
  @IsString()
  @IsOptional()
  image?: string;

  @ApiProperty({ description: 'Intended role for new user registration', required: false, enum: UserRole })
  @IsEnum(UserRole)
  @IsOptional()
  intendedRole?: UserRole;
}

