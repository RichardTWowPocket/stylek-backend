import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AdminBrandsQueryDto } from './dto/admin-brands-query.dto';
import { AdminCreatorsQueryDto } from './dto/admin-creators-query.dto';
import { AdminCampaignsQueryDto } from './dto/admin-campaigns-query.dto';
import { VerifyBrandDto } from './dto/verify-brand.dto';
import { SuspendUserDto } from './dto/suspend-user.dto';
import { BrandVerifyStatus } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getBrands(query: AdminBrandsQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.verifyStatus) {
      where.verifyStatus = query.verifyStatus;
    }

    const [brands, total] = await Promise.all([
      this.prisma.brand.findMany({
        where,
        include: {
          owner: {
            select: {
              id: true,
              name: true,
              email: true,
              phoneNumber: true,
              isSuspended: true,
            },
          },
          channels: {
            select: {
              type: true,
              label: true,
              url: true,
            },
          },
          _count: {
            select: {
              campaigns: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.brand.count({ where }),
    ]);

    return {
      data: brands,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async verifyBrand(brandId: string, dto: VerifyBrandDto) {
    const brand = await this.prisma.brand.findUnique({
      where: { id: brandId },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    const updateData: any = {
      verifyStatus: dto.verifyStatus,
    };

    if (dto.verifyStatus === BrandVerifyStatus.VERIFIED) {
      updateData.verifyRejectedReason = null;
    } else if (dto.rejectReason) {
      updateData.verifyRejectedReason = dto.rejectReason;
    }

    const updatedBrand = await this.prisma.brand.update({
      where: { id: brandId },
      data: updateData,
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return updatedBrand;
  }

  async getCreators(query: AdminCreatorsQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.verifyStatus) {
      where.verifyStatus = query.verifyStatus;
    }

    const [creators, total] = await Promise.all([
      this.prisma.creator.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phoneNumber: true,
              isSuspended: true,
            },
          },
          platforms: {
            select: {
              platformType: true,
              handle: true,
              followers: true,
            },
          },
          _count: {
            select: {
              applications: true,
              tasks: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.creator.count({ where }),
    ]);

    return {
      data: creators,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async suspendUser(userId: string, dto: SuspendUserDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role === 'ADMIN') {
      throw new BadRequestException('Cannot suspend admin users');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        isSuspended: dto.isSuspended,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isSuspended: true,
        createdAt: true,
      },
    });

    return updatedUser;
  }

  async getCampaigns(query: AdminCampaignsQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.brandId) {
      where.brandId = query.brandId;
    }

    const [campaigns, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        include: {
          brand: {
            select: {
              id: true,
              name: true,
              logoUrl: true,
              verifyStatus: true,
            },
          },
          deliverables: {
            select: {
              deliverableType: true,
              quantity: true,
            },
          },
          _count: {
            select: {
              applications: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.campaign.count({ where }),
    ]);

    return {
      data: campaigns,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getWalletLogs(query: {
    type?: 'brand' | 'creator' | 'all';
    page?: number;
    limit?: number;
  }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const brandTransactions = query.type === 'creator' ? [] : await this.prisma.brandWalletTransaction.findMany({
      take: query.type === 'brand' ? limit : Math.ceil(limit / 2),
      skip: query.type === 'brand' ? skip : 0,
      include: {
        brand: {
          select: {
            id: true,
            name: true,
          },
        },
        performedByUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const creatorTransactions = query.type === 'brand' ? [] : await this.prisma.creatorWalletTransaction.findMany({
      take: query.type === 'creator' ? limit : Math.ceil(limit / 2),
      skip: query.type === 'creator' ? skip : 0,
      include: {
        creator: {
          select: {
            id: true,
            displayName: true,
          },
        },
        performedByUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Combine and sort by createdAt
    const allTransactions = [...brandTransactions, ...creatorTransactions]
      .sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return dateB - dateA;
      })
      .slice(0, limit);

    // Get total counts
    const [brandTotal, creatorTotal] = await Promise.all([
      query.type === 'creator' ? Promise.resolve(0) : this.prisma.brandWalletTransaction.count(),
      query.type === 'brand' ? Promise.resolve(0) : this.prisma.creatorWalletTransaction.count(),
    ]);

    const total = query.type === 'brand' ? brandTotal : query.type === 'creator' ? creatorTotal : brandTotal + creatorTotal;

    return {
      data: allTransactions,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getAdminSummary() {
    const [
      brandsPendingVerification,
      topupsPending,
      withdrawalsPending,
      totalLockedFunds,
      recentTopups,
      recentWithdrawals,
    ] = await Promise.all([
      this.prisma.brand.count({
        where: { verifyStatus: BrandVerifyStatus.UNVERIFIED },
      }),
      this.prisma.brandTopUpRequest.count({
        where: { status: 'PENDING' },
      }),
      this.prisma.withdrawalRequest.count({
        where: { status: 'PENDING' },
      }),
      this.prisma.brand.aggregate({
        _sum: {
          lockedBalance: true,
        },
      }),
      this.prisma.brandTopUpRequest.findMany({
        where: { status: 'PENDING' },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          brand: {
            select: {
              name: true,
            },
          },
        },
      }),
      this.prisma.withdrawalRequest.findMany({
        where: { status: 'PENDING' },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          creator: {
            select: {
              displayName: true,
            },
          },
        },
      }),
    ]);

    return {
      brandsPendingVerification,
      topupsPending,
      withdrawalsPending,
      totalLockedFunds: totalLockedFunds._sum.lockedBalance || 0,
      recentTopups: recentTopups.map((topup) => ({
        id: topup.id,
        brandName: topup.brand.name,
        amount: topup.amount,
        status: topup.status,
      })),
      recentWithdrawals: recentWithdrawals.map((withdrawal) => ({
        id: withdrawal.id,
        creatorName: withdrawal.creator.displayName,
        amount: withdrawal.amount,
        status: withdrawal.status,
      })),
    };
  }

  async getBrandDetail(brandId: string) {
    const brand = await this.prisma.brand.findUnique({
      where: { id: brandId },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true,
            isSuspended: true,
          },
        },
        channels: {
          select: {
            type: true,
            label: true,
            url: true,
          },
        },
        _count: {
          select: {
            campaigns: true,
          },
        },
      },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return {
      ...brand,
      walletSummary: {
        availableBalance: brand.availableBalance,
        lockedBalance: brand.lockedBalance,
      },
    };
  }

  async getUsers(query: { role?: string; status?: string; search?: string; page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.role) {
      where.role = query.role;
    }

    if (query.status === 'SUSPENDED') {
      where.isSuspended = true;
    } else if (query.status === 'ACTIVE') {
      where.isSuspended = false;
    }

    if (query.search) {
      where.OR = [
        { email: { contains: query.search, mode: 'insensitive' } },
        { name: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isSuspended: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users.map((user) => ({
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.isSuspended ? 'SUSPENDED' : 'ACTIVE',
        createdAt: user.createdAt.toISOString(),
        suspendedAt: user.isSuspended ? user.createdAt.toISOString() : undefined,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}

