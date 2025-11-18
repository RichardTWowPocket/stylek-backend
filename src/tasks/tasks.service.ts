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
      if (task.status !== TaskStatus.DRAFT_APPROVED) {
        throw new BadRequestException(
          `Cannot submit live content. Draft must be approved first. Current status: ${task.status}`,
        );
      }
    } else {
      // If no pre-approval, can submit from PENDING
      if (task.status !== TaskStatus.PENDING) {
        throw new BadRequestException(
          `Cannot submit live content for task with status ${task.status}. Task must be PENDING.`,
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

  async getCampaignTasks(userId: string, campaignId: string) {
    // Get brand ID and verify ownership
    const brandId = await this.authorizationService.getBrandIdForUser(userId);
    await this.authorizationService.ensureBrandOwnsCampaign(brandId, campaignId);

    // Get all tasks for this campaign
    const tasks = await this.prisma.creatorTask.findMany({
      where: {
        application: {
          campaignId: campaignId,
        },
      },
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

    return tasks;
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
      // REQUEST_REVISION - keep as LIVE_SUBMITTED but add note
      // Or create a new status LIVE_REVISION_REQUESTED if needed
      // For now, we'll keep it as LIVE_SUBMITTED with revision note
      newStatus = TaskStatus.LIVE_SUBMITTED;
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

