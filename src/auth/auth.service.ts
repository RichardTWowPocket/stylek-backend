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
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { JwtPayload } from './strategies/jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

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
}

