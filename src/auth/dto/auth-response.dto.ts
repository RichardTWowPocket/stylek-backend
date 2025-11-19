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
    brandId?: string | null;
    creatorId?: string | null;
  };

  @ApiProperty({ 
    example: 1, 
    description: '1 if user has profile (Brand or Creator), 0 if not',
    enum: [0, 1]
  })
  hasProfile!: 0 | 1;
}


