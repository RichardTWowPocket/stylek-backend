import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateCreatorDto } from './dto/update-creator.dto';
import { UpdatePlatformsDto } from './dto/update-platforms.dto';
import { UpdateBankDto } from './dto/update-bank.dto';
import { ApplicationStatus, CampaignStatus, TaskStatus } from '@prisma/client';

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

  async getCreatorTasks(userId: string, query: { status?: string; page?: number; pageSize?: number }) {
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    const page = query.page || 1;
    const limit = query.pageSize || 20;
    const skip = (page - 1) * limit;

    const where: any = {
      creatorId: creator.id,
    };

    // Validate and set status filter - only use valid TaskStatus enum values
    if (query.status) {
      const validStatuses: string[] = [
        'PENDING',
        'DRAFT_SUBMITTED',
        'DRAFT_APPROVED',
        'DRAFT_REVISION_REQUESTED',
        'LIVE_SUBMITTED',
        'LIVE_APPROVED',
        'LIVE_REJECTED',
      ];
      
      if (validStatuses.includes(query.status)) {
        where.status = query.status as any;
      }
      // If invalid status, don't filter by status (ignore invalid values)
    }

    const [tasks, total] = await Promise.all([
      this.prisma.creatorTask.findMany({
        where,
        include: {
          application: {
            include: {
              campaign: {
                select: {
                  id: true,
                  title: true,
                  status: true,
                  requirePreApproval: true,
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
          reviewedByBrandUser: {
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
        skip,
        take: limit,
      }),
      this.prisma.creatorTask.count({ where }),
    ]);

    // Transform tasks to match frontend expectations
    const transformedTasks = tasks.map((task) => ({
      id: task.id,
      campaignId: task.application.campaign.id,
      creator: {
        id: creator.id,
        displayName: creator.displayName,
        avatarUrl: creator.avatarUrl,
      },
      deliverableType: task.deliverableType,
      status: task.status,
      draftAssetLink: task.draftAssetLink,
      draftCaption: task.draftCaption,
      livePostLink: task.livePostLink,
      liveScreenshotLink: task.liveScreenshotLink,
      lastReviewNote: task.lastReviewNote,
      reviewedBy: task.reviewedByBrandUser?.name,
      reviewedAt: task.reviewedAt?.toISOString(),
      deadline: task.deadline?.toISOString(),
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
      campaign: {
        id: task.application.campaign.id,
        title: task.application.campaign.title,
        status: task.application.campaign.status,
        requirePreApproval: task.application.campaign.requirePreApproval,
        brand: task.application.campaign.brand,
      },
      captionGuideline: task.campaignDeliverable?.captionGuideline,
      requiredHashtags: task.campaignDeliverable?.requiredHashtags || [],
      requiredMentions: task.campaignDeliverable?.requiredMentions || [],
      promoCodeOrLink: task.campaignDeliverable?.promoCodeOrLink,
    }));

    return {
      data: transformedTasks,
      total,
      page,
      pageSize: limit,
    };
  }

  async getCreatorCampaignSummary(userId: string) {
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    // Get accepted applications for ongoing campaigns
    const acceptedApplications = await this.prisma.campaignApplication.findMany({
      where: {
        creatorId: creator.id,
        status: ApplicationStatus.ACCEPTED,
        campaign: {
          status: CampaignStatus.ONGOING,
        },
      },
      include: {
        campaign: {
          select: {
            id: true,
          },
        },
        tasks: {
          select: {
            deadline: true,
          },
          where: {
            status: {
              notIn: [
                TaskStatus.LIVE_APPROVED,
                TaskStatus.LIVE_REJECTED,
              ],
            },
          },
        },
      },
    });

    const ongoingCount = acceptedApplications.length;

    // Find nearest deadline from all tasks
    const allDeadlines = acceptedApplications
      .flatMap((app) => app.tasks.map((task) => task.deadline))
      .filter((deadline): deadline is Date => deadline !== null)
      .sort((a, b) => a.getTime() - b.getTime());

    const nearestDeadline = allDeadlines.length > 0 ? allDeadlines[0] : null;

    return {
      ongoingCount,
      nearestDeadline: nearestDeadline?.toISOString(),
    };
  }

  async getCreatorPublicProfile(creatorId: string) {
    const creator = await this.prisma.creator.findUnique({
      where: { id: creatorId },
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
          },
        },
      },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    // Calculate stats
    const completedCampaigns = await this.prisma.campaignApplication.count({
      where: {
        creatorId: creator.id,
        status: ApplicationStatus.ACCEPTED,
        tasks: {
          some: {
            status: {
              in: [TaskStatus.LIVE_APPROVED],
            },
          },
        },
      },
    });

    return {
      id: creator.id,
      displayName: creator.displayName,
      avatarUrl: creator.avatarUrl,
      city: creator.city,
      province: creator.province,
      mainNiche: creator.mainNiche,
      additionalNiches: creator.additionalNiches || [],
      verificationStatus: creator.verifyStatus,
      platforms: creator.platforms.map((platform) => ({
        id: platform.id,
        type: platform.platformType,
        handle: platform.handle,
        profileUrl: platform.profileUrl,
        followers: platform.followers,
        avgViews: platform.avgViews,
        avgLikes: platform.avgLikes,
      })),
      stats: {
        completedCampaigns,
      },
    };
  }

  async searchCreators(query: {
    search?: string;
    mainNiche?: string;
    platform?: string;
    city?: string;
    province?: string;
    page?: number;
    limit?: number;
    pageSize?: number;
  }) {
    const page = query.page || 1;
    const limit = query.pageSize || query.limit || 20;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    // Search by name, niche, or bio
    if (query.search) {
      where.OR = [
        { displayName: { contains: query.search, mode: 'insensitive' } },
        { mainNiche: { contains: query.search, mode: 'insensitive' } },
        { bio: { contains: query.search, mode: 'insensitive' } },
        { additionalNiches: { has: query.search } },
      ];
    }

    // Filter by main niche
    if (query.mainNiche) {
      where.mainNiche = { contains: query.mainNiche, mode: 'insensitive' };
    }

    // Filter by city
    if (query.city) {
      where.city = { contains: query.city, mode: 'insensitive' };
    }

    // Filter by province
    if (query.province) {
      where.province = { contains: query.province, mode: 'insensitive' };
    }

    // Filter by platform (if specified, only show creators with that platform)
    const includePlatforms: any = {};
    if (query.platform) {
      includePlatforms.platforms = {
        some: {
          platformType: query.platform as any,
        },
      };
    }

    // Combine where conditions
    const finalWhere = {
      ...where,
      ...includePlatforms,
    };

    const [creators, total] = await Promise.all([
      this.prisma.creator.findMany({
        where: finalWhere,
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
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.creator.count({ where: finalWhere }),
    ]);

    // Calculate stats for each creator
    const creatorsWithStats = await Promise.all(
      creators.map(async (creator) => {
        const completedCampaigns = await this.prisma.campaignApplication.count({
          where: {
            creatorId: creator.id,
            status: ApplicationStatus.ACCEPTED,
            tasks: {
              some: {
                status: {
                  in: [TaskStatus.LIVE_APPROVED],
                },
              },
            },
          },
        });

        return {
          id: creator.id,
          displayName: creator.displayName,
          avatarUrl: creator.avatarUrl,
          bio: creator.bio,
          city: creator.city,
          province: creator.province,
          mainNiche: creator.mainNiche,
          additionalNiches: creator.additionalNiches || [],
          verificationStatus: creator.verifyStatus,
          platforms: creator.platforms.map((platform) => ({
            id: platform.id,
            type: platform.platformType,
            handle: platform.handle,
            profileUrl: platform.profileUrl,
            followers: platform.followers,
            avgViews: platform.avgViews,
            avgLikes: platform.avgLikes,
            isPrimary: platform.isPrimary,
          })),
          stats: {
            completedCampaigns,
          },
        };
      }),
    );

    return {
      data: creatorsWithStats,
      total,
      page,
      pageSize: limit,
    };
  }
}

