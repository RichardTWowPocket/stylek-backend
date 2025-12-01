import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';
import { Cache } from 'cache-manager';
import { PrismaService } from '../prisma/prisma.service';
import { AuthorizationService } from '../common/services/authorization.service';
import { FinancialLoggerService } from '../common/services/financial-logger.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { InviteCreatorDto } from './dto/invite-creator.dto';
import { WalletService } from '../wallet/wallet.service';
import { CampaignStatus, DeliverableType, RewardType, CampaignType, PromoType, TaskStatus, ApplicationStatus, SocialPlatformType } from '@prisma/client';

@Injectable()
export class CampaignsService {
  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
    private authorizationService: AuthorizationService,
    private financialLogger: FinancialLoggerService,
    private notificationsService: NotificationsService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async createCampaign(userId: string, dto: CreateCampaignDto) {
    // Get brand for the user
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    // Validate dates
    const applyStartDate = new Date(dto.applyStartDate);
    const applyEndDate = new Date(dto.applyEndDate);
    const postDeadline = new Date(dto.postDeadline);

    if (applyEndDate <= applyStartDate) {
      throw new BadRequestException('applyEndDate must be after applyStartDate');
    }

    if (postDeadline <= applyEndDate) {
      throw new BadRequestException('postDeadline must be after applyEndDate');
    }

    // Validate deliverables
    if (!dto.deliverables || dto.deliverables.length === 0) {
      throw new BadRequestException('At least one deliverable is required');
    }

    // Create campaign with deliverables in transaction
    const campaign = await this.prisma.$transaction(async (tx) => {
      // Create campaign
      const createdCampaign = await tx.campaign.create({
        data: {
          brandId: brand.id,
          title: dto.title,
          goals: dto.goals,
          campaignType: dto.campaignType,
          promoType: dto.promoType,
          productName: dto.productName,
          productImages: dto.productImages,
          productLink: dto.productLink,
          normalPrice: dto.normalPrice,
          rewardType: dto.rewardType,
          feePerCreator: dto.feePerCreator,
          estimatedProductValue: dto.estimatedProductValue,
          slots: dto.slots,
          eligibleRegions: dto.eligibleRegions,
          applyStartDate,
          applyEndDate,
          announcementDate: dto.announcementDate ? new Date(dto.announcementDate) : null,
          postDeadline,
          requirePreApproval: dto.requirePreApproval ?? false,
          briefAttachmentUrl: dto.briefAttachmentUrl,
          status: CampaignStatus.DRAFT,
        },
      });

      // Create deliverables
      await Promise.all(
        dto.deliverables.map((deliverable) =>
          tx.campaignDeliverable.create({
            data: {
              campaignId: createdCampaign.id,
              deliverableType: deliverable.deliverableType,
              quantity: deliverable.quantity,
              captionGuideline: deliverable.captionGuideline,
              requiredHashtags: deliverable.requiredHashtags || [],
              requiredMentions: deliverable.requiredMentions || [],
              promoCodeOrLink: deliverable.promoCodeOrLink,
            },
          }),
        ),
      );

      return createdCampaign;
    });

    // Return campaign with deliverables
    return this.prisma.campaign.findUnique({
      where: { id: campaign.id },
      include: {
        deliverables: true,
        brand: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
          },
        },
      },
    });
  }

  async updateCampaign(userId: string, campaignId: string, dto: UpdateCampaignDto) {
    // Get brand ID and verify ownership
    const brandId = await this.authorizationService.getBrandIdForUser(userId);
    await this.authorizationService.ensureBrandOwnsCampaign(brandId, campaignId);

    // Get campaign for status check
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    // Only allow update if status is DRAFT or OPEN
    if (campaign.status !== CampaignStatus.DRAFT && campaign.status !== CampaignStatus.OPEN) {
      throw new BadRequestException(
        `Cannot update campaign with status ${campaign.status}. Only DRAFT or OPEN campaigns can be updated.`,
      );
    }

    // Validate dates if provided
    if (dto.applyStartDate || dto.applyEndDate || dto.postDeadline) {
      const applyStartDate = dto.applyStartDate ? new Date(dto.applyStartDate) : campaign.applyStartDate;
      const applyEndDate = dto.applyEndDate ? new Date(dto.applyEndDate) : campaign.applyEndDate;
      const postDeadline = dto.postDeadline ? new Date(dto.postDeadline) : campaign.postDeadline;

      if (applyEndDate <= applyStartDate) {
        throw new BadRequestException('applyEndDate must be after applyStartDate');
      }

      if (postDeadline <= applyEndDate) {
        throw new BadRequestException('postDeadline must be after applyEndDate');
      }
    }

    // Update campaign and deliverables in transaction
    const updatedCampaign = await this.prisma.$transaction(async (tx) => {
      // Update campaign
      const updated = await tx.campaign.update({
        where: { id: campaignId },
        data: {
          ...(dto.title && { title: dto.title }),
          ...(dto.goals && { goals: dto.goals }),
          ...(dto.campaignType && { campaignType: dto.campaignType }),
          ...(dto.promoType && { promoType: dto.promoType }),
          ...(dto.productName && { productName: dto.productName }),
          ...(dto.productImages && { productImages: dto.productImages }),
          ...(dto.productLink !== undefined && { productLink: dto.productLink }),
          ...(dto.normalPrice !== undefined && { normalPrice: dto.normalPrice }),
          ...(dto.rewardType && { rewardType: dto.rewardType }),
          ...(dto.feePerCreator !== undefined && { feePerCreator: dto.feePerCreator }),
          ...(dto.estimatedProductValue !== undefined && { estimatedProductValue: dto.estimatedProductValue }),
          ...(dto.slots && { slots: dto.slots }),
          ...(dto.eligibleRegions && { eligibleRegions: dto.eligibleRegions }),
          ...(dto.applyStartDate && { applyStartDate: new Date(dto.applyStartDate) }),
          ...(dto.applyEndDate && { applyEndDate: new Date(dto.applyEndDate) }),
          ...(dto.announcementDate !== undefined && {
            announcementDate: dto.announcementDate ? new Date(dto.announcementDate) : null,
          }),
          ...(dto.postDeadline && { postDeadline: new Date(dto.postDeadline) }),
          ...(dto.requirePreApproval !== undefined && { requirePreApproval: dto.requirePreApproval }),
          ...(dto.briefAttachmentUrl !== undefined && { briefAttachmentUrl: dto.briefAttachmentUrl }),
        },
      });

      // Update deliverables if provided
      if (dto.deliverables) {
        if (dto.deliverables.length === 0) {
          throw new BadRequestException('At least one deliverable is required');
        }

        // Delete existing deliverables
        await tx.campaignDeliverable.deleteMany({
          where: { campaignId: campaignId },
        });

        // Create new deliverables
        await Promise.all(
          dto.deliverables.map((deliverable) =>
            tx.campaignDeliverable.create({
              data: {
                campaignId: campaignId,
                deliverableType: deliverable.deliverableType,
                quantity: deliverable.quantity,
                captionGuideline: deliverable.captionGuideline,
                requiredHashtags: deliverable.requiredHashtags || [],
                requiredMentions: deliverable.requiredMentions || [],
                promoCodeOrLink: deliverable.promoCodeOrLink,
              },
            }),
          ),
        );
      }

      return updated;
    });

    // Return updated campaign with deliverables
    return this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        deliverables: true,
        brand: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
          },
        },
      },
    });
  }

  async publishCampaign(userId: string, campaignId: string, idempotencyKey?: string, requestId?: string) {
    // Get brand ID and verify ownership
    const brandId = await this.authorizationService.getBrandIdForUser(userId);
    await this.authorizationService.ensureBrandOwnsCampaign(brandId, campaignId);

    // Get campaign
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        deliverables: true,
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    // Only allow publish if status is DRAFT
    if (campaign.status !== CampaignStatus.DRAFT) {
      throw new BadRequestException(
        `Cannot publish campaign with status ${campaign.status}. Only DRAFT campaigns can be published.`,
      );
    }

    // Validate that campaign has deliverables
    if (!campaign.deliverables || campaign.deliverables.length === 0) {
      throw new BadRequestException('Campaign must have at least one deliverable before publishing');
    }

    // Calculate total to lock (only if reward type includes fee)
    let totalToLock = 0;
    if (campaign.rewardType === RewardType.FREE_PRODUCT_PLUS_FEE && campaign.feePerCreator) {
      totalToLock = campaign.feePerCreator * campaign.slots;
    }

    // Lock funds if needed
    if (totalToLock > 0) {
      await this.walletService.lockFundsForCampaign(
        brandId,
        campaignId,
        totalToLock,
        userId,
        idempotencyKey,
        requestId,
      );
    }

    // Update campaign status
    const updatedCampaign = await this.prisma.campaign.update({
      where: { id: campaignId },
      data: {
        status: CampaignStatus.OPEN,
      },
      include: {
        deliverables: true,
        brand: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
          },
        },
      },
    });

    return updatedCampaign;
  }

  async completeCampaign(userId: string, campaignId: string, requestId?: string) {
    // Get brand ID and verify ownership
    const brandId = await this.authorizationService.getBrandIdForUser(userId);
    await this.authorizationService.ensureBrandOwnsCampaign(brandId, campaignId);

    // Get campaign
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        applications: {
          include: {
            tasks: true,
          },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    // Calculate total paid out
    let totalPaidOut = 0;
    if (campaign.rewardType === RewardType.FREE_PRODUCT_PLUS_FEE && campaign.feePerCreator) {
      // Count approved tasks
      const approvedTasksCount = campaign.applications.reduce((count, app) => {
        return count + app.tasks.filter((t) => t.status === TaskStatus.LIVE_APPROVED).length;
      }, 0);
      totalPaidOut = campaign.feePerCreator * approvedTasksCount;
    }

    // Calculate remaining locked funds
    const totalLocked = campaign.feePerCreator ? campaign.feePerCreator * campaign.slots : 0;
    const remainingLocked = totalLocked - totalPaidOut;

    // Unlock remaining funds if any
    if (remainingLocked > 0 && campaign.rewardType === RewardType.FREE_PRODUCT_PLUS_FEE) {
      await this.walletService.unlockRemainingFunds(
        brandId,
        campaignId,
        remainingLocked,
        userId,
      );

      // Log fund unlock
      this.financialLogger.logFundUnlock({
        requestId,
        userId,
        brandId,
        campaignId,
        amount: remainingLocked,
        status: 'success',
      });
    }

    // Log campaign completion
    this.financialLogger.logCampaignComplete({
      requestId,
      userId,
      brandId,
      campaignId,
      totalPaidOut,
      remainingUnlocked: remainingLocked,
      status: 'success',
    });

    // Update campaign status
    const updatedCampaign = await this.prisma.campaign.update({
      where: { id: campaignId },
      data: {
        status: CampaignStatus.COMPLETED,
      },
      include: {
        deliverables: true,
        brand: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
          },
        },
      },
    });

    return updatedCampaign;
  }

  async getBrandCampaigns(
    userId: string,
    query: {
      status?: CampaignStatus;
      search?: string;
      page?: number;
      limit?: number;
      pageSize?: number;
    } = {},
  ) {
    // Get brand for the user
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    // Pagination setup
    const page = query.page || 1;
    const limit = Math.min(query.limit || query.pageSize || 20, 50); // Max 50 items per page
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      brandId: brand.id,
    };

    // Filter by status
    if (query.status) {
      where.status = query.status;
    }

    // Filter by search (title or productName)
    if (query.search) {
      where.OR = [
        {
          title: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
        {
          productName: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
      ];
    }

    // Get campaigns with pagination
    const [campaigns, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        include: {
          deliverables: true,
          applications: {
            select: {
              id: true,
              status: true,
              createdAt: true,
            },
          },
          brand: {
            select: {
              id: true,
              name: true,
              logoUrl: true,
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
      total,
      page,
      pageSize: limit,
    };
  }

  async discoverCampaigns(query: {
    search?: string;
    category?: string;
    location?: string;
    city?: string;
    province?: string;
    platform?: DeliverableType;
    rewardType?: RewardType;
    campaignType?: CampaignType;
    promoType?: PromoType;
    page?: number;
    limit?: number;
    pageSize?: number;
  }) {
    // Validate and enforce max limit
    const page = query.page || 1;
    const limit = Math.min(query.limit || query.pageSize || 20, 50); // Max 50 items per page
    const skip = (page - 1) * limit;

    // Generate cache key based on query parameters
    const cacheKey = this.generateCacheKey(query, page, limit);

    // Try to get from cache
    const cachedResult = await this.cacheManager.get(cacheKey);
    if (cachedResult) {
      return cachedResult;
    }

    // Build where clause
    const where: any = {
      status: CampaignStatus.OPEN, // Only show OPEN campaigns
    };

    // Build AND conditions array for complex filters
    const andConditions: any[] = [];

    // Search in campaign title and brand name
    if (query.search) {
      andConditions.push({
        OR: [
          {
            title: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
          {
            brand: {
              name: {
                contains: query.search,
                mode: 'insensitive',
              },
            },
          },
        ],
      });
    }

    // Filter by category (from brand)
    if (query.category) {
      andConditions.push({
        brand: {
          category: {
            contains: query.category,
            mode: 'insensitive',
          },
        },
      });
    }

    // Filter by location (from brand or campaign eligibleRegions)
    if (query.location || query.city || query.province) {
      if (query.city) {
        andConditions.push({
          OR: [
            { brand: { city: { contains: query.city, mode: 'insensitive' } } },
            { eligibleRegions: { has: query.city } },
          ],
        });
      }

      if (query.province) {
        andConditions.push({
          OR: [
            { brand: { province: { contains: query.province, mode: 'insensitive' } } },
            { eligibleRegions: { has: query.province } },
          ],
        });
      }

      if (query.location) {
        andConditions.push({
          OR: [
            { brand: { city: { contains: query.location, mode: 'insensitive' } } },
            { brand: { province: { contains: query.location, mode: 'insensitive' } } },
            { eligibleRegions: { has: query.location } },
          ],
        });
      }
    }

    // Apply all AND conditions if any exist
    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    // Filter by platform (deliverable type)
    if (query.platform) {
      where.deliverables = {
        some: {
          deliverableType: query.platform,
        },
      };
    }

    // Filter by reward type
    if (query.rewardType) {
      where.rewardType = query.rewardType;
    }

    // Filter by campaign type
    if (query.campaignType) {
      where.campaignType = query.campaignType;
    }

    // Filter by promo type
    if (query.promoType) {
      where.promoType = query.promoType;
    }

    // Get campaigns with pagination
    const [campaigns, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        include: {
          brand: {
            select: {
              id: true,
              name: true,
              logoUrl: true,
              category: true,
              city: true,
              province: true,
              verifyStatus: true,
            },
          },
          deliverables: {
            select: {
              id: true,
              deliverableType: true,
              quantity: true,
              captionGuideline: true,
              requiredHashtags: true,
              requiredMentions: true,
              promoCodeOrLink: true,
            },
          },
          applications: {
            select: {
              id: true,
              status: true,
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

    // Transform campaigns to match frontend expectations
    const transformedCampaigns = campaigns.map((campaign) => ({
      id: campaign.id,
      title: campaign.title,
      goals: campaign.goals,
      campaignType: campaign.campaignType,
      promoType: campaign.promoType,
      productName: campaign.productName,
      productImages: campaign.productImages,
      productLink: campaign.productLink,
      normalPrice: campaign.normalPrice,
      rewardType: campaign.rewardType,
      feePerCreator: campaign.feePerCreator,
      estimatedProductValue: campaign.estimatedProductValue,
      slots: campaign.slots,
      eligibleRegions: campaign.eligibleRegions,
      applyStartDate: campaign.applyStartDate.toISOString(),
      applyEndDate: campaign.applyEndDate.toISOString(),
      announcementDate: campaign.announcementDate?.toISOString(),
      postDeadline: campaign.postDeadline.toISOString(),
      requirePreApproval: campaign.requirePreApproval,
      briefAttachmentUrl: campaign.briefAttachmentUrl,
      status: campaign.status,
      createdAt: campaign.createdAt.toISOString(),
      updatedAt: campaign.updatedAt.toISOString(),
      deliverables: campaign.deliverables,
      brand: campaign.brand,
      // Add application count info if needed
      applicationCount: campaign.applications?.length || 0,
      acceptedCount: campaign.applications?.filter((a) => a.status === 'ACCEPTED').length || 0,
    }));

    const result = {
      data: transformedCampaigns,
      total,
      page,
      pageSize: limit,
    };

    // Cache the result with TTL (30-60 seconds, using 45 as default)
    // TTL varies slightly based on query complexity to avoid cache stampede
    const ttl = this.calculateCacheTTL(query);
    await this.cacheManager.set(cacheKey, result, ttl);

    return result;
  }

  /**
   * Generate cache key based on query parameters
   */
  private generateCacheKey(
    query: {
      category?: string;
      location?: string;
      city?: string;
      province?: string;
      platform?: DeliverableType;
      rewardType?: RewardType;
      campaignType?: CampaignType;
      promoType?: PromoType;
      page?: number;
      limit?: number;
    },
    page: number,
    limit: number,
  ): string {
    const parts = ['campaigns:discover'];
    
    if (query.category) parts.push(`cat:${query.category}`);
    if (query.location) parts.push(`loc:${query.location}`);
    if (query.city) parts.push(`city:${query.city}`);
    if (query.province) parts.push(`prov:${query.province}`);
    if (query.platform) parts.push(`plat:${query.platform}`);
    if (query.rewardType) parts.push(`reward:${query.rewardType}`);
    if (query.campaignType) parts.push(`type:${query.campaignType}`);
    if (query.promoType) parts.push(`promo:${query.promoType}`);
    
    parts.push(`page:${page}`);
    parts.push(`limit:${limit}`);

    return parts.join(':');
  }

  /**
   * Calculate cache TTL based on query complexity
   * More complex queries get shorter TTL to ensure freshness
   */
  private calculateCacheTTL(query: {
    category?: string;
    location?: string;
    city?: string;
    province?: string;
    platform?: DeliverableType;
    rewardType?: RewardType;
    campaignType?: CampaignType;
    promoType?: PromoType;
  }): number {
    // Base TTL: 45 seconds
    let ttl = 45;

    // Reduce TTL for complex queries (more filters = shorter cache)
    const filterCount = [
      query.category,
      query.location,
      query.city,
      query.province,
      query.platform,
      query.rewardType,
      query.campaignType,
      query.promoType,
    ].filter(Boolean).length;

    // More filters = shorter cache (30-60 seconds range)
    if (filterCount > 4) {
      ttl = 30; // 30 seconds for complex queries
    } else if (filterCount > 2) {
      ttl = 40; // 40 seconds for moderate queries
    } else {
      ttl = 60; // 60 seconds for simple queries
    }

    return ttl * 1000; // Convert to milliseconds
  }

  async getCampaignById(campaignId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        brand: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
            bannerUrl: true,
            description: true,
            category: true,
            city: true,
            province: true,
            verifyStatus: true,
            channels: {
              select: {
                type: true,
                label: true,
                url: true,
              },
            },
          },
        },
        deliverables: {
          orderBy: {
            deliverableType: 'asc',
          },
        },
        applications: {
          select: {
            id: true,
            status: true,
            createdAt: true,
          },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return campaign;
  }

  async inviteCreator(userId: string, campaignId: string, dto: InviteCreatorDto) {
    // Get brand ID and verify ownership
    const brandId = await this.authorizationService.getBrandIdForUser(userId);
    await this.authorizationService.ensureBrandOwnsCampaign(brandId, campaignId);

    // Get campaign
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        brand: {
          select: {
            id: true,
            name: true,
          },
        },
        deliverables: true,
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    // Check if campaign is OPEN or SELECTION (can invite during these statuses)
    if (campaign.status !== CampaignStatus.OPEN && campaign.status !== CampaignStatus.SELECTION) {
      throw new BadRequestException(`Cannot invite creators to campaign with status ${campaign.status}. Campaign must be OPEN or SELECTION.`);
    }

    // Get creator
    const creator = await this.prisma.creator.findUnique({
      where: { id: dto.creatorId },
      include: {
        platforms: true,
        user: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!creator) {
      throw new NotFoundException('Creator not found');
    }

    // Validate creator has the selected platform
    const hasPlatform = creator.platforms.some(
      (p) => p.platformType === dto.selectedPlatform,
    );

    if (!hasPlatform) {
      throw new BadRequestException(
        `Creator does not have a ${dto.selectedPlatform} platform`,
      );
    }

    // Check if already applied or invited
    const existingApplication = await this.prisma.campaignApplication.findUnique({
      where: {
        campaignId_creatorId: {
          campaignId: campaign.id,
          creatorId: creator.id,
        },
      },
    });

    if (existingApplication) {
      throw new BadRequestException('Creator has already applied or been invited to this campaign');
    }

    // Create application with ACCEPTED status (since it's an invitation)
    const application = await this.prisma.campaignApplication.create({
      data: {
        campaignId: campaign.id,
        creatorId: creator.id,
        selectedPlatform: dto.selectedPlatform,
        selectedPlatformHandle: dto.selectedPlatformHandle,
        status: ApplicationStatus.ACCEPTED, // Directly accepted since it's an invitation
      },
      include: {
        campaign: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    // Create tasks for each deliverable
    const tasks = await Promise.all(
      campaign.deliverables.map((deliverable) =>
        this.prisma.creatorTask.create({
          data: {
            applicationId: application.id,
            creatorId: creator.id,
            campaignDeliverableId: deliverable.id,
            deliverableType: deliverable.deliverableType,
            requiredQuantity: deliverable.quantity,
            status: TaskStatus.PENDING,
          },
        }),
      ),
    );

    // Send notification to creator
    await this.notificationsService.notifyCampaignInvitation(
      creator.user.id,
      campaign.title,
      campaign.brand.name,
      application.id,
      dto.message,
    );

    return {
      application: {
        id: application.id,
        status: application.status,
        selectedPlatform: application.selectedPlatform,
        createdAt: application.createdAt,
      },
      tasks: tasks.map((task) => ({
        id: task.id,
        deliverableType: task.deliverableType,
        status: task.status,
      })),
    };
  }
}

