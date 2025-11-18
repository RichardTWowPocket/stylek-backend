import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuthorizationService {
  constructor(private prisma: PrismaService) {}

  /**
   * Ensures that a brand owns a campaign.
   * Throws NotFoundException if campaign doesn't exist.
   * Throws ForbiddenException if brand doesn't own the campaign.
   */
  async ensureBrandOwnsCampaign(brandId: string, campaignId: string): Promise<void> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { id: true, brandId: true },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    if (campaign.brandId !== brandId) {
      throw new ForbiddenException('You do not have permission to access this campaign');
    }
  }

  /**
   * Ensures that a creator owns a task.
   * Throws NotFoundException if task doesn't exist.
   * Throws ForbiddenException if creator doesn't own the task.
   */
  async ensureCreatorOwnsTask(creatorId: string, taskId: string): Promise<void> {
    const task = await this.prisma.creatorTask.findUnique({
      where: { id: taskId },
      include: {
        application: {
          select: {
            creatorId: true,
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (task.application.creatorId !== creatorId) {
      throw new ForbiddenException('You do not have permission to access this task');
    }
  }

  /**
   * Gets brand ID for a user ID.
   * Throws NotFoundException if brand profile doesn't exist.
   */
  async getBrandIdForUser(userId: string): Promise<string> {
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
      select: { id: true },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    return brand.id;
  }

  /**
   * Gets creator ID for a user ID.
   * Throws NotFoundException if creator profile doesn't exist.
   */
  async getCreatorIdForUser(userId: string): Promise<string> {
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    return creator.id;
  }
}

