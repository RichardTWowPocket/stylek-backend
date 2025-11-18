import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateCreatorDto } from './dto/update-creator.dto';
import { UpdatePlatformsDto } from './dto/update-platforms.dto';
import { UpdateBankDto } from './dto/update-bank.dto';
import { ApplicationStatus } from '@prisma/client';

@Injectable()
export class CreatorsService {
  constructor(private prisma: PrismaService) {}

  async getCreatorProfile(userId: string) {
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
      include: {
        platforms: {
          orderBy: [
            { isPrimary: 'desc' },
            { platformType: 'asc' },
          ],
        },
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
          },
        },
      },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    return creator;
  }

  async updateCreatorProfile(userId: string, dto: UpdateCreatorDto) {
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    const updatedCreator = await this.prisma.creator.update({
      where: { userId },
      data: {
        ...(dto.displayName && { displayName: dto.displayName }),
        ...(dto.creatorType && { creatorType: dto.creatorType }),
        ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
        ...(dto.bio !== undefined && { bio: dto.bio }),
        ...(dto.mainNiche !== undefined && { mainNiche: dto.mainNiche }),
        ...(dto.additionalNiches !== undefined && { additionalNiches: dto.additionalNiches }),
        ...(dto.city !== undefined && { city: dto.city }),
        ...(dto.province !== undefined && { province: dto.province }),
        ...(dto.gender !== undefined && { gender: dto.gender }),
        ...(dto.ageRange !== undefined && { ageRange: dto.ageRange }),
      },
      include: {
        platforms: {
          orderBy: [
            { isPrimary: 'desc' },
            { platformType: 'asc' },
          ],
        },
      },
    });

    return updatedCreator;
  }

  async updatePlatforms(userId: string, dto: UpdatePlatformsDto) {
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    // Validate that we have at least one platform
    if (!dto.platforms || dto.platforms.length === 0) {
      throw new BadRequestException('At least one platform is required');
    }

    // Validate that only one platform is marked as primary
    const primaryCount = dto.platforms.filter((p) => p.isPrimary).length;
    if (primaryCount > 1) {
      throw new BadRequestException('Only one platform can be marked as primary');
    }

    // If no platform is marked as primary, mark the first one as primary
    const platformsToUpdate = dto.platforms.map((platform, index) => ({
      ...platform,
      isPrimary: platform.isPrimary ?? (index === 0 && primaryCount === 0),
    }));

    // Use transaction to replace all platforms
    const result = await this.prisma.$transaction(async (tx) => {
      // Delete existing platforms
      await tx.creatorPlatform.deleteMany({
        where: { creatorId: creator.id },
      });

      // Create new platforms
      const createdPlatforms = await Promise.all(
        platformsToUpdate.map((platform) =>
          tx.creatorPlatform.create({
            data: {
              creatorId: creator.id,
              platformType: platform.platformType,
              handle: platform.handle,
              profileUrl: platform.profileUrl,
              followers: platform.followers,
              avgViews: platform.avgViews,
              avgLikes: platform.avgLikes,
              isPrimary: platform.isPrimary ?? false,
            },
          }),
        ),
      );

      return createdPlatforms;
    });

    return result;
  }

  async updateBankInfo(userId: string, dto: UpdateBankDto) {
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    const updatedCreator = await this.prisma.creator.update({
      where: { userId },
      data: {
        bankAccountName: dto.bankAccountName,
        bankAccountNumber: dto.bankAccountNumber,
        bankName: dto.bankName,
      },
    });

    return updatedCreator;
  }

  async getCreatorCampaigns(userId: string) {
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    // Get campaigns based on applications
    const applications = await this.prisma.campaignApplication.findMany({
      where: {
        creatorId: creator.id,
        status: {
          in: [ApplicationStatus.ACCEPTED],
        },
      },
      include: {
        campaign: {
          include: {
            brand: {
              select: {
                id: true,
                name: true,
                logoUrl: true,
              },
            },
            deliverables: true,
          },
        },
        tasks: {
          select: {
            id: true,
            status: true,
            deliverableType: true,
            requiredQuantity: true,
            deadline: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return applications.map((app) => ({
      application: {
        id: app.id,
        status: app.status,
        selectedPlatform: app.selectedPlatform,
        createdAt: app.createdAt,
      },
      campaign: app.campaign,
      tasks: app.tasks,
    }));
  }

  async getCreatorTasks(userId: string, status?: string) {
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    const where: any = {
      creatorId: creator.id,
    };

    if (status) {
      where.status = status;
    }

    const tasks = await this.prisma.creatorTask.findMany({
      where,
      include: {
        application: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
                status: true,
                brand: {
                  select: {
                    id: true,
                    name: true,
                    logoUrl: true,
                  },
                },
              },
            },
          },
        },
        campaignDeliverable: {
          select: {
            captionGuideline: true,
            requiredHashtags: true,
            requiredMentions: true,
            promoCodeOrLink: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return tasks;
  }
}

