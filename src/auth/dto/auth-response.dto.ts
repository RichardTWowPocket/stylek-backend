import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class AuthResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken!: string;

  @ApiProperty({
    example: {
      id: 'clx1234567890',
      email: 'john@example.com',
      name: 'John Doe',
      role: UserRole.BRAND,
    },
  })
  user!: {
    id: string;
    email: string | null;
    name: string | null;
    role: UserRole;
    image: string | null;
  };
}


