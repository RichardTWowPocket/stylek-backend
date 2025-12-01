import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthorizationService } from '../common/services/authorization.service';
import { WalletService } from '../wallet/wallet.service';
import { NotificationsService } from '../notifications/notifications.service';
import { SubmitDraftDto } from './dto/submit-draft.dto';
import { SubmitLiveDto } from './dto/submit-live.dto';
import { ReviewDraftDto, DraftReviewAction } from './dto/review-draft.dto';
import { ReviewLiveDto, LiveReviewAction } from './dto/review-live.dto';
import {
  TaskStatus,
  CampaignStatus,
  RewardType,
} from '@prisma/client';

@Injectable()
export class TasksService {
  constructor(
    private prisma: PrismaService,
    private authorizationService: AuthorizationService,
    private walletService: WalletService,
    private notificationsService: NotificationsService,
  ) {}

  async submitDraft(userId: string, taskId: string, dto: SubmitDraftDto) {
    // Get creator ID and verify ownership
    const creatorId = await this.authorizationService.getCreatorIdForUser(userId);
    await this.authorizationService.ensureCreatorOwnsTask(creatorId, taskId);

    // Get task with campaign info
    const task = await this.prisma.creatorTask.findUnique({
      where: { id: taskId },
      include: {
        application: {
          include: {
            campaign: true,
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    // Check if campaign requires pre-approval
    if (!task.application.campaign.requirePreApproval) {
      throw new BadRequestException('This campaign does not require pre-approval. Please submit live content directly.');
    }

    // Check task status
    if (task.status !== TaskStatus.PENDING && task.status !== TaskStatus.DRAFT_REVISION_REQUESTED) {
      throw new BadRequestException(
        `Cannot submit draft for task with status ${task.status}. Task must be PENDING or DRAFT_REVISION_REQUESTED.`,
      );
    }

    // Update task
    const updatedTask = await this.prisma.creatorTask.update({
      where: { id: taskId },
      data: {
        draftAssetLink: dto.draftAssetLink,
        draftCaption: dto.draftCaption,
        status: TaskStatus.DRAFT_SUBMITTED,
      },
      include: {
        application: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
                requirePreApproval: true,
              },
            },
          },
        },
        campaignDeliverable: true,
      },
    });

    return updatedTask;
  }

  async submitLive(userId: string, taskId: string, dto: SubmitLiveDto) {
    // Get creator ID and verify ownership
    const creatorId = await this.authorizationService.getCreatorIdForUser(userId);
    await this.authorizationService.ensureCreatorOwnsTask(creatorId, taskId);

    // Get task with campaign info
    const task = await this.prisma.creatorTask.findUnique({
      where: { id: taskId },
      include: {
        application: {
          include: {
            campaign: true,
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const campaign = task.application.campaign;

    // Check if campaign requires pre-approval
    if (campaign.requirePreApproval) {
      // If pre-approval required, must have DRAFT_APPROVED status
      // OR can resubmit if LIVE_REVISION_REQUESTED (revision was requested)
      if (
        task.status !== TaskStatus.DRAFT_APPROVED &&
        task.status !== TaskStatus.LIVE_REVISION_REQUESTED
      ) {
        throw new BadRequestException(
          `Cannot submit live content. Draft must be approved first, or resubmit after revision request. Current status: ${task.status}`,
        );
      }
    } else {
      // If no pre-approval, can submit from PENDING
      // OR can resubmit if LIVE_REVISION_REQUESTED (revision was requested)
      if (
        task.status !== TaskStatus.PENDING &&
        task.status !== TaskStatus.LIVE_REVISION_REQUESTED
      ) {
        throw new BadRequestException(
          `Cannot submit live content for task with status ${task.status}. Task must be PENDING, or resubmit after revision request.`,
        );
      }
    }

    // Update task
    const updatedTask = await this.prisma.creatorTask.update({
      where: { id: taskId },
      data: {
        livePostLink: dto.livePostLink,
        liveScreenshotLink: dto.liveScreenshotLink,
        status: TaskStatus.LIVE_SUBMITTED,
      },
      include: {
        application: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
                requirePreApproval: true,
              },
            },
          },
        },
        campaignDeliverable: true,
      },
    });

    return updatedTask;
  }

  async getTaskById(userId: string, taskId: string) {
    // Get user to determine role
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        brand: true,
        creator: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get task
    const task = await this.prisma.creatorTask.findUnique({
      where: { id: taskId },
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
        creator: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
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
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    // Verify access
    if (user.creator && task.creatorId !== user.creator.id) {
      throw new ForbiddenException('You do not have permission to view this task');
    }

    if (user.brand && task.application.campaign.brand.id !== user.brand.id) {
      throw new ForbiddenException('You do not have permission to view this task');
    }

    // Transform task to match frontend expectations (same structure as getCreatorTasks)
    return {
      id: task.id,
      campaignId: task.application.campaign.id,
      creator: task.creator,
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
    };
  }

  async getCampaignTasks(
    userId: string,
    campaignId: string,
    filters?: { status?: string; platform?: string; search?: string },
  ) {
    // Get brand ID and verify ownership
    const brandId = await this.authorizationService.getBrandIdForUser(userId);
    await this.authorizationService.ensureBrandOwnsCampaign(brandId, campaignId);

    // Build where clause
    const where: any = {
      application: {
        campaignId: campaignId,
      },
    };

    // Apply status filter
    if (filters?.status) {
      where.status = filters.status as any;
    }

    // Apply platform filter (from application)
    if (filters?.platform) {
      where.application.selectedPlatform = filters.platform as any;
    }

    // Apply search filter (by creator name)
    if (filters?.search) {
      where.creator = {
        displayName: {
          contains: filters.search,
          mode: 'insensitive',
        },
      };
    }

    // Get all tasks for this campaign
    const tasks = await this.prisma.creatorTask.findMany({
      where,
      include: {
        creator: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
            platforms: {
              select: {
                platformType: true,
                handle: true,
                followers: true,
              },
            },
          },
        },
        application: {
          select: {
            id: true,
            selectedPlatform: true,
            selectedPlatformHandle: true,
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
    });

    // Transform tasks to match frontend expectations
    const transformedTasks = tasks.map((task) => ({
      id: task.id,
      campaignId: campaignId,
      creator: {
        id: task.creator.id,
        displayName: task.creator.displayName,
        avatarUrl: task.creator.avatarUrl,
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
      deadline: task.deadline?.toISOString() || '',
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
      captionGuideline: task.campaignDeliverable?.captionGuideline,
      requiredHashtags: task.campaignDeliverable?.requiredHashtags || [],
      requiredMentions: task.campaignDeliverable?.requiredMentions || [],
      promoCodeOrLink: task.campaignDeliverable?.promoCodeOrLink,
    }));

    // Calculate summary
    const summary = {
      total: transformedTasks.length,
      pending: transformedTasks.filter((t) => t.status === TaskStatus.PENDING).length,
      draftSubmitted: transformedTasks.filter((t) => t.status === TaskStatus.DRAFT_SUBMITTED).length,
      liveSubmitted: transformedTasks.filter((t) => 
        t.status === TaskStatus.LIVE_SUBMITTED || t.status === TaskStatus.LIVE_REVISION_REQUESTED
      ).length,
      approved: transformedTasks.filter((t) => 
        t.status === TaskStatus.DRAFT_APPROVED || t.status === TaskStatus.LIVE_APPROVED
      ).length,
    };

    return {
      data: transformedTasks,
      total: transformedTasks.length,
      summary,
    };
  }

  async reviewDraft(
    userId: string,
    taskId: string,
    dto: ReviewDraftDto,
  ) {
    // Get brand user
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        brand: true,
      },
    });

    if (!user || !user.brand) {
      throw new NotFoundException('Brand profile not found');
    }

    // Get task with campaign info
    const task = await this.prisma.creatorTask.findUnique({
      where: { id: taskId },
      include: {
        application: {
          include: {
            campaign: true,
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    // Verify campaign belongs to brand
    if (task.application.campaign.brandId !== user.brand.id) {
      throw new ForbiddenException('You do not have permission to review this task');
    }

    // Check task status
    if (task.status !== TaskStatus.DRAFT_SUBMITTED) {
      throw new BadRequestException(
        `Cannot review draft for task with status ${task.status}. Task must be DRAFT_SUBMITTED.`,
      );
    }

    // Determine new status based on action
    let newStatus: TaskStatus;
    if (dto.action === DraftReviewAction.APPROVE) {
      newStatus = TaskStatus.DRAFT_APPROVED;
    } else {
      newStatus = TaskStatus.DRAFT_REVISION_REQUESTED;
    }

    // Update task
    const updatedTask = await this.prisma.creatorTask.update({
      where: { id: taskId },
      data: {
        status: newStatus,
        lastReviewNote: dto.note,
        reviewedByBrandUserId: userId,
        reviewedAt: new Date(),
      },
      include: {
        application: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
        creator: {
          select: {
            id: true,
            displayName: true,
            userId: true,
          },
        },
        campaignDeliverable: true,
      },
    });

    // Notify creator
    if (updatedTask.creator.userId) {
      if (dto.action === DraftReviewAction.APPROVE) {
        await this.notificationsService.notifyDraftReviewed(
          updatedTask.creator.userId,
          updatedTask.application.campaign.title,
          'approved',
          taskId,
        );
      } else {
        await this.notificationsService.notifyDraftReviewed(
          updatedTask.creator.userId,
          updatedTask.application.campaign.title,
          'revision_requested',
          taskId,
        );
      }
    }

    return updatedTask;
  }

  async reviewLive(
    userId: string,
    taskId: string,
    dto: ReviewLiveDto,
    idempotencyKey?: string,
    requestId?: string,
  ) {
    // Get brand user
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        brand: true,
      },
    });

    if (!user || !user.brand) {
      throw new NotFoundException('Brand profile not found');
    }

    // Get task with campaign info
    const task = await this.prisma.creatorTask.findUnique({
      where: { id: taskId },
      include: {
        application: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
                feePerCreator: true,
                rewardType: true,
                brandId: true,
              },
            },
          },
        },
        creator: {
          select: {
            userId: true,
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    // Verify campaign belongs to brand
    if (task.application.campaign.brandId !== user.brand.id) {
      throw new ForbiddenException('You do not have permission to review this task');
    }

    // Check task status
    if (task.status !== TaskStatus.LIVE_SUBMITTED) {
      throw new BadRequestException(
        `Cannot review live content for task with status ${task.status}. Task must be LIVE_SUBMITTED.`,
      );
    }

    // Determine new status based on action
    let newStatus: TaskStatus;
    if (dto.action === LiveReviewAction.APPROVE) {
      newStatus = TaskStatus.LIVE_APPROVED;

      // Trigger payout if reward type includes fee
      if (
        task.application.campaign.rewardType === RewardType.FREE_PRODUCT_PLUS_FEE &&
        task.application.campaign.feePerCreator &&
        task.application.campaign.feePerCreator > 0
      ) {
        await this.walletService.payoutToCreator(
          task.application.campaign.brandId,
          task.creatorId,
          task.application.campaign.id,
          taskId,
          task.application.campaign.feePerCreator,
          userId,
          idempotencyKey,
          requestId,
        );

        // Notify creator about reward
        if (task.creator.userId) {
          await this.notificationsService.notifyRewardReceived(
            task.creator.userId,
            task.application.campaign.feePerCreator,
            task.application.campaign.title,
            taskId,
          );
        }
      }
    } else if (dto.action === LiveReviewAction.REJECT) {
      newStatus = TaskStatus.LIVE_REJECTED;
    } else {
      // REQUEST_REVISION - change status to LIVE_REVISION_REQUESTED
      newStatus = TaskStatus.LIVE_REVISION_REQUESTED;
    }

    // Update task
    const updatedTask = await this.prisma.creatorTask.update({
      where: { id: taskId },
      data: {
        status: newStatus,
        lastReviewNote: dto.note,
        reviewedByBrandUserId: userId,
        reviewedAt: new Date(),
      },
      include: {
        application: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
                feePerCreator: true,
              },
            },
            creator: {
              select: {
                userId: true,
              },
            },
          },
        },
        creator: {
          select: {
            id: true,
            displayName: true,
            userId: true,
          },
        },
        campaignDeliverable: true,
      },
    });

    // Notify creator
    if (updatedTask.creator.userId) {
      const action = dto.action === LiveReviewAction.APPROVE
        ? 'approved'
        : dto.action === LiveReviewAction.REJECT
        ? 'rejected'
        : 'revision_requested';

      await this.notificationsService.notifyLiveReviewed(
        updatedTask.creator.userId,
        updatedTask.application.campaign.title,
        action,
        taskId,
      );
    }

    return updatedTask;
  }
}

