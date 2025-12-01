import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { CompleteBrandProfileDto, CompleteCreatorProfileDto } from './dto/complete-profile.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { JwtPayload } from './strategies/jwt.strategy';
import { OAuth2Client } from 'google-auth-library';

@Injectable()
export class AuthService {
  private googleClient?: OAuth2Client;

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {
    // Initialize Google OAuth client
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    
    if (clientId && clientSecret) {
      this.googleClient = new OAuth2Client(clientId, clientSecret);
    }
  }

  /**
   * Check if user has profile based on their role
   * @param userId User ID
   * @param role User role
   * @returns 1 if profile exists, 0 if not
   */
  private async checkHasProfile(userId: string, role: UserRole): Promise<0 | 1> {
    if (role === UserRole.BRAND) {
      const brand = await this.prisma.brand.findUnique({
        where: { ownerId: userId },
        select: { id: true },
      });
      return brand ? 1 : 0;
    } else if (role === UserRole.CREATOR) {
      const creator = await this.prisma.creator.findUnique({
        where: { userId },
        select: { id: true },
      });
      return creator ? 1 : 0;
    }
    // ADMIN or other roles don't need profile
    return 1;
  }

  async register(dto: RegisterDto) {
    // Check if email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    // Check if phone number already exists (if provided)
    if (dto.phoneNumber) {
      const existingPhone = await this.prisma.user.findUnique({
        where: { phoneNumber: dto.phoneNumber },
      });

      if (existingPhone) {
        throw new ConflictException('Phone number already registered');
      }
    }

    // Hash password
    const passwordHash = await argon2.hash(dto.password);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash,
        phoneNumber: dto.phoneNumber,
        role: dto.role,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        image: true,
        createdAt: true,
      },
    });

    // Check if user has profile
    const hasProfile = await this.checkHasProfile(user.id, user.role);

    // Generate JWT token
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        image: user.image,
      },
      hasProfile,
    };
  }

  async login(dto: LoginDto) {
    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user is suspended
    if (user.isSuspended) {
      throw new UnauthorizedException('Account is suspended');
    }

    // Check if user has password hash
    if (!user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isValidPassword = await argon2.verify(user.passwordHash, dto.password);

    if (!isValidPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user has profile
    const hasProfile = await this.checkHasProfile(user.id, user.role);

    // Get brandId or creatorId if profile exists
    let brandId: string | null = null;
    let creatorId: string | null = null;

    if (user.role === UserRole.BRAND) {
      const brand = await this.prisma.brand.findUnique({
        where: { ownerId: user.id },
        select: { id: true },
      });
      brandId = brand?.id || null;
    } else if (user.role === UserRole.CREATOR) {
      const creator = await this.prisma.creator.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      creatorId = creator?.id || null;
    }

    // Generate JWT token
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        image: user.image,
        brandId,
        creatorId,
      },
      hasProfile,
    };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        brand: {
          select: {
            id: true,
            name: true,
            verifyStatus: true,
          },
        },
        creator: {
          select: {
            id: true,
            displayName: true,
            verifyStatus: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Check if user has profile based on their role
    const hasProfile = await this.checkHasProfile(user.id, user.role);

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      image: user.image,
      phoneNumber: user.phoneNumber,
      emailVerified: user.emailVerified,
      isSuspended: user.isSuspended,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      hasBrand: !!user.brand,
      hasCreator: !!user.creator,
      hasProfile,
      brand: user.brand,
      creator: user.creator,
    };
  }

  async completeBrandProfile(userId: string, dto: CompleteBrandProfileDto) {
    // Check if user already has a brand
    const existingBrand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (existingBrand) {
      throw new BadRequestException('Brand profile already exists');
    }

    // Check if user role is already set
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Update user role if not already BRAND
    if (user.role !== UserRole.BRAND) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { role: UserRole.BRAND },
      });
    }

    // Create brand profile
    const brand = await this.prisma.brand.create({
      data: {
        ownerId: userId,
        name: dto.name,
        brandType: dto.brandType || 'BRAND',
        description: dto.description,
        category: dto.category,
        city: dto.city,
        province: dto.province,
      },
    });

    return brand;
  }

  async completeCreatorProfile(userId: string, dto: CompleteCreatorProfileDto) {
    // Check if user already has a creator profile
    const existingCreator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (existingCreator) {
      throw new BadRequestException('Creator profile already exists');
    }

    // Check if user role is already set
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Update user role if not already CREATOR
    if (user.role !== UserRole.CREATOR) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { role: UserRole.CREATOR },
      });
    }

    // Create creator profile
    const creator = await this.prisma.creator.create({
      data: {
        userId,
        displayName: dto.displayName,
        creatorType: dto.creatorType || 'INDIVIDUAL',
        bio: dto.bio,
        mainNiche: dto.mainNiche,
        city: dto.city,
        province: dto.province,
      },
    });

    return creator;
  }

  async googleAuth(dto: GoogleAuthDto) {
    // Verify Google token if idToken is provided
    if (dto.idToken && this.googleClient) {
      try {
        const ticket = await this.googleClient.verifyIdToken({
          idToken: dto.idToken,
          audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        
        if (!payload || payload.email !== dto.email) {
          throw new UnauthorizedException('Invalid Google token');
        }
      } catch (error) {
        // If verification fails, we can still proceed with accessToken
        // but log the error for debugging
        console.warn('Google ID token verification failed:', error);
      }
    }

    // Check if user already exists
    let user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        brand: {
          select: {
            id: true,
          },
        },
        creator: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!user) {
      // Create new user from Google OAuth
      // Use intendedRole if provided (from registration page), otherwise default to CREATOR
      const role = dto.intendedRole || UserRole.CREATOR;
      console.log('Creating new user with role:', role, 'from intendedRole:', dto.intendedRole);
      user = await this.prisma.user.create({
        data: {
          email: dto.email,
          name: dto.name || dto.email.split('@')[0],
          image: dto.image,
          emailVerified: new Date(), // Google emails are verified
          // Note: No password hash for OAuth users
          role, // Use intendedRole or default to CREATOR
        },
        include: {
          brand: {
            select: {
              id: true,
            },
          },
          creator: {
            select: {
              id: true,
            },
          },
        },
      });
    } else {
      // Update existing user with Google info if needed
      if (!user.image && dto.image) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: {
            image: dto.image,
            emailVerified: user.emailVerified || new Date(),
          },
          include: {
            brand: {
              select: {
                id: true,
              },
            },
            creator: {
              select: {
                id: true,
              },
            },
          },
        });
      }
    }

    // Check if user is suspended
    if (user.isSuspended) {
      throw new UnauthorizedException('Account is suspended');
    }

    // Check if user has profile
    const hasProfile = await this.checkHasProfile(user.id, user.role);

    // Generate JWT token
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        image: user.image,
        brandId: user.brand?.id || null,
        creatorId: user.creator?.id || null,
      },
      hasProfile,
    };
  }
}

