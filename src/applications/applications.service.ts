import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthorizationService } from '../common/services/authorization.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ApplyCampaignDto } from './dto/apply-campaign.dto';
import { ApplicationQueryDto } from './dto/application-query.dto';
import {
  CampaignStatus,
  ApplicationStatus,
  TaskStatus,
  DeliverableType,
  SocialPlatformType,
} from '@prisma/client';

@Injectable()
export class ApplicationsService {
  constructor(
    private prisma: PrismaService,
    private authorizationService: AuthorizationService,
    private notificationsService: NotificationsService,
  ) {}

  async applyToCampaign(userId: string, campaignId: string, dto: ApplyCampaignDto) {
    // Get creator
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
      include: {
        platforms: true,
      },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    // Get campaign
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        deliverables: true,
        applications: {
          where: { creatorId: creator.id },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    // Check if campaign is OPEN
    if (campaign.status !== CampaignStatus.OPEN) {
      throw new BadRequestException(`Cannot apply to campaign with status ${campaign.status}. Campaign must be OPEN.`);
    }

    // Check if already applied
    if (campaign.applications.length > 0) {
      throw new BadRequestException('You have already applied to this campaign');
    }

    // Check date range
    const now = new Date();
    if (now < campaign.applyStartDate) {
      throw new BadRequestException('Campaign application period has not started yet');
    }

    if (now > campaign.applyEndDate) {
      throw new BadRequestException('Campaign application period has ended');
    }

    // Validate creator has the selected platform
    const hasPlatform = creator.platforms.some(
      (p) => p.platformType === dto.selectedPlatform,
    );

    if (!hasPlatform) {
      throw new BadRequestException(
        `You must have a ${dto.selectedPlatform} platform in your profile to apply`,
      );
    }

    // Create application
    const application = await this.prisma.campaignApplication.create({
      data: {
        campaignId: campaign.id,
        creatorId: creator.id,
        selectedPlatform: dto.selectedPlatform,
        selectedPlatformHandle: dto.selectedPlatformHandle,
        applyNote: dto.applyNote,
        sampleContentUrls: dto.sampleContentUrls || [],
        status: ApplicationStatus.APPLIED,
      },
      include: {
        campaign: {
          select: {
            id: true,
            title: true,
            status: true,
          },
        },
      },
    });

    return application;
  }

  async getCreatorApplications(userId: string, query: ApplicationQueryDto) {
    // Get creator
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    const page = query.page || 1;
    const limit = query.limit || query.pageSize || 20;
    const skip = (page - 1) * limit;

    const where: any = {
      creatorId: creator.id,
    };

    if (query.status) {
      where.status = query.status;
    }

    const [applications, total] = await Promise.all([
      this.prisma.campaignApplication.findMany({
        where,
        include: {
          campaign: {
            select: {
              id: true,
              title: true,
              status: true,
              campaignType: true,
              productName: true,
              productImages: true,
              rewardType: true,
              feePerCreator: true,
              estimatedProductValue: true,
              applyEndDate: true,
              postDeadline: true,
              brand: {
                select: {
                  id: true,
                  name: true,
                  logoUrl: true,
                },
              },
            },
          },
          tasks: {
            select: {
              id: true,
              status: true,
              deliverableType: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.campaignApplication.count({ where }),
    ]);

    // Transform applications to match frontend expectations
    const transformedApplications = applications.map((app) => ({
      id: app.id,
      status: app.status,
      selectedPlatform: app.selectedPlatform,
      selectedPlatformHandle: app.selectedPlatformHandle,
      applyNote: app.applyNote,
      sampleContentUrls: app.sampleContentUrls || [],
      createdAt: app.createdAt.toISOString(),
      updatedAt: app.updatedAt.toISOString(),
      campaign: {
        id: app.campaign.id,
        title: app.campaign.title,
        status: app.campaign.status,
        campaignType: app.campaign.campaignType,
        productName: app.campaign.productName,
        productImages: app.campaign.productImages,
        rewardType: app.campaign.rewardType,
        feePerCreator: app.campaign.feePerCreator,
        estimatedProductValue: app.campaign.estimatedProductValue,
        applyEndDate: app.campaign.applyEndDate.toISOString(),
        postDeadline: app.campaign.postDeadline.toISOString(),
        brand: app.campaign.brand,
      },
      tasks: app.tasks.map((task) => ({
        id: task.id,
        status: task.status,
        deliverableType: task.deliverableType,
      })),
    }));

    return {
      data: transformedApplications,
      total,
      page,
      pageSize: limit,
    };
  }

  async getCampaignApplicants(
    userId: string,
    campaignId: string,
    query: {
      status?: ApplicationStatus;
      platform?: SocialPlatformType;
      search?: string;
      page?: number;
      limit?: number;
      pageSize?: number;
    } = {},
  ) {
    // Get brand ID and verify ownership
    const brandId = await this.authorizationService.getBrandIdForUser(userId);
    await this.authorizationService.ensureBrandOwnsCampaign(brandId, campaignId);

    // Get campaign for deliverables
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        deliverables: true,
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    // Map deliverable types to platform types
    const deliverableToPlatform: Record<DeliverableType, SocialPlatformType> = {
      INSTAGRAM_POST: SocialPlatformType.INSTAGRAM,
      INSTAGRAM_REELS: SocialPlatformType.INSTAGRAM,
      INSTAGRAM_STORY: SocialPlatformType.INSTAGRAM,
      TIKTOK_VIDEO: SocialPlatformType.TIKTOK,
      YOUTUBE_SHORT: SocialPlatformType.YOUTUBE,
      YOUTUBE_VIDEO: SocialPlatformType.YOUTUBE,
      BLOG_ARTICLE: SocialPlatformType.BLOG,
      MARKETPLACE_REVIEW: SocialPlatformType.INSTAGRAM,
    };

    const platformTypes = campaign.deliverables
      .map((d) => deliverableToPlatform[d.deliverableType] || SocialPlatformType.INSTAGRAM)
      .filter((value, index, self) => self.indexOf(value) === index); // Remove duplicates

    // Build where clause for filtering
    const page = query.page || 1;
    const limit = query.pageSize || query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {
      campaignId: campaign.id,
    };

    // Filter by status
    if (query.status) {
      where.status = query.status;
    }

    // Filter by platform
    if (query.platform) {
      where.selectedPlatform = query.platform;
    }

    // Filter by search (creator name or apply note)
    if (query.search) {
      where.OR = [
        {
          creator: {
            displayName: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
        },
        {
          applyNote: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
      ];
    }

    // Get applicants with pagination
    const [applicants, total] = await Promise.all([
      this.prisma.campaignApplication.findMany({
        where,
        include: {
          creator: {
            include: {
              platforms: {
                where: platformTypes.length > 0 ? {
                  platformType: {
                    in: platformTypes,
                  },
                } : undefined,
              },
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.campaignApplication.count({ where }),
    ]);

    // Get all applications for summary (without pagination)
    const allApplications = await this.prisma.campaignApplication.findMany({
      where: { campaignId: campaign.id },
      select: { status: true },
    });

    // Calculate summary
    const summary = {
      total: allApplications.length,
      applied: allApplications.filter((a) => a.status === ApplicationStatus.APPLIED).length,
      accepted: allApplications.filter((a) => a.status === ApplicationStatus.ACCEPTED).length,
      rejected: allApplications.filter((a) => a.status === ApplicationStatus.REJECTED).length,
      waitlisted: allApplications.filter((a) => a.status === ApplicationStatus.WAITLISTED).length,
    };

    // Transform applicants to match frontend interface
    const transformedApplicants = applicants.map((app) => ({
      id: app.id,
      status: app.status,
      selectedPlatform: app.selectedPlatform,
      selectedPlatformHandle: app.selectedPlatformHandle || undefined,
      applyNote: app.applyNote || undefined,
      sampleContentUrls: app.sampleContentUrls || [],
      createdAt: app.createdAt.toISOString(),
      updatedAt: app.updatedAt.toISOString(),
      creator: {
        id: app.creator.id,
        displayName: app.creator.displayName,
        avatarUrl: app.creator.avatarUrl || undefined,
        city: app.creator.city || undefined,
        province: app.creator.province || undefined,
        mainNiche: app.creator.mainNiche || undefined,
        additionalNiches: app.creator.additionalNiches || [],
        platforms: app.creator.platforms.map((p) => ({
          id: p.id,
          type: p.platformType, // Map platformType to type for frontend
          handle: p.handle,
          profileUrl: p.profileUrl || undefined,
          followers: p.followers || undefined,
          avgViews: p.avgViews || undefined,
          avgLikes: p.avgLikes || undefined,
        })),
      },
    }));

    return {
      data: transformedApplicants,
      total,
      page,
      pageSize: limit,
      summary,
    };
  }

  async acceptApplication(
    userId: string,
    campaignId: string,
    applicationId: string,
  ) {
    // Get brand
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    // Get campaign and verify ownership
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        deliverables: true,
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    if (campaign.brandId !== brand.id) {
      throw new ForbiddenException('You do not have permission to accept applications for this campaign');
    }

    // Get application
    const application = await this.prisma.campaignApplication.findUnique({
      where: { id: applicationId },
      include: {
        creator: {
          include: {
            user: {
              select: {
                id: true,
              },
            },
          },
        },
        campaign: {
          select: {
            title: true,
            brand: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    if (application.campaignId !== campaignId) {
      throw new BadRequestException('Application does not belong to this campaign');
    }

    if (application.status !== ApplicationStatus.APPLIED) {
      throw new BadRequestException(`Cannot accept application with status ${application.status}. Only APPLIED applications can be accepted.`);
    }

    // Accept application and generate tasks in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Update application status
      const updatedApplication = await tx.campaignApplication.update({
        where: { id: applicationId },
        data: {
          status: ApplicationStatus.ACCEPTED,
        },
      });

      // Generate CreatorTask for each deliverable
      const tasks = await Promise.all(
        campaign.deliverables.map((deliverable) =>
          tx.creatorTask.create({
            data: {
              applicationId: application.id,
              creatorId: application.creatorId,
              campaignDeliverableId: deliverable.id,
              deliverableType: deliverable.deliverableType,
              requiredQuantity: deliverable.quantity,
              status: TaskStatus.PENDING,
              deadline: campaign.postDeadline,
            },
          }),
        ),
      );

      return {
        application: updatedApplication,
        tasks,
      };
    });

    // Notify creator
    if (application.creator.user?.id) {
      await this.notificationsService.notifyCampaignAccepted(
        application.creator.user.id,
        application.campaign.title,
        application.campaign.brand.name,
        application.id,
      );
    }

    return result;
  }

  async rejectApplication(
    userId: string,
    campaignId: string,
    applicationId: string,
  ) {
    // Get brand
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    // Get campaign and verify ownership
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    if (campaign.brandId !== brand.id) {
      throw new ForbiddenException('You do not have permission to reject applications for this campaign');
    }

    // Get application
    const application = await this.prisma.campaignApplication.findUnique({
      where: { id: applicationId },
      include: {
        creator: {
          include: {
            user: {
              select: {
                id: true,
              },
            },
          },
        },
        campaign: {
          select: {
            title: true,
            brand: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    if (application.campaignId !== campaignId) {
      throw new BadRequestException('Application does not belong to this campaign');
    }

    if (application.status !== ApplicationStatus.APPLIED) {
      throw new BadRequestException(`Cannot reject application with status ${application.status}. Only APPLIED applications can be rejected.`);
    }

    // Update application status
    const updatedApplication = await this.prisma.campaignApplication.update({
      where: { id: applicationId },
      data: {
        status: ApplicationStatus.REJECTED,
      },
    });

    // Notify creator
    if (application.creator.user?.id) {
      await this.notificationsService.notifyCampaignRejected(
        application.creator.user.id,
        application.campaign.title,
        application.campaign.brand.name,
        application.id,
      );
    }

    return updatedApplication;
  }

  async waitlistApplication(
    userId: string,
    campaignId: string,
    applicationId: string,
  ) {
    // Get brand
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    // Get campaign and verify ownership
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    if (campaign.brandId !== brand.id) {
      throw new ForbiddenException('You do not have permission to waitlist applications for this campaign');
    }

    // Get application
    const application = await this.prisma.campaignApplication.findUnique({
      where: { id: applicationId },
      include: {
        creator: {
          include: {
            user: {
              select: {
                id: true,
              },
            },
          },
        },
        campaign: {
          select: {
            title: true,
            brand: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    if (application.campaignId !== campaignId) {
      throw new BadRequestException('Application does not belong to this campaign');
    }

    if (application.status !== ApplicationStatus.APPLIED) {
      throw new BadRequestException(`Cannot waitlist application with status ${application.status}. Only APPLIED applications can be waitlisted.`);
    }

    // Update application status
    const updatedApplication = await this.prisma.campaignApplication.update({
      where: { id: applicationId },
      data: {
        status: ApplicationStatus.WAITLISTED,
      },
    });

    // TODO: Add waitlist notification method to notifications service
    // Notify creator
    // if (application.creator.user?.id) {
    //   await this.notificationsService.notifyCampaignWaitlisted(
    //     application.creator.user.id,
    //     application.campaign.title,
    //     application.campaign.brand.name,
    //     application.id,
    //   );
    // }

    return updatedApplication;
  }
}

