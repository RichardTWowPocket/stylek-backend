import { UserRole } from '@prisma/client';

export interface JwtUser {
  id: string;
  email: string | null;
  role: UserRole;
}

