import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  NotificationType,
  ApplicationStatus,
  TaskStatus,
} from '@prisma/client';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async createNotification(
    userId: string,
    type: NotificationType,
    title: string,
    body: string,
    data?: any,
  ) {
    return this.prisma.notification.create({
      data: {
        userId,
        type,
        title,
        body,
        data: data ? JSON.parse(JSON.stringify(data)) : undefined,
      },
    });
  }

  async getUserNotifications(
    userId: string,
    isRead?: boolean,
    page: number = 1,
    pageSize: number = 20,
  ) {
    const where: any = { userId };

    if (isRead !== undefined) {
      where.isRead = isRead;
    }

    const skip = (page - 1) * pageSize;

    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: pageSize,
      }),
      this.prisma.notification.count({ where }),
    ]);

    // Map notification types to frontend categories
    const mapNotificationType = (type: NotificationType): 'CAMPAIGN' | 'WALLET' | 'SYSTEM' => {
      if (
        type === NotificationType.CAMPAIGN_APPLIED ||
        type === NotificationType.CAMPAIGN_ACCEPTED ||
        type === NotificationType.CAMPAIGN_REJECTED ||
        type === NotificationType.CAMPAIGN_INVITATION ||
        type === NotificationType.CONTENT_DRAFT_REVIEWED ||
        type === NotificationType.CONTENT_LIVE_REVIEWED
      ) {
        return 'CAMPAIGN';
      }
      if (
        type === NotificationType.WALLET_REWARD_RECEIVED ||
        type === NotificationType.WITHDRAWAL_STATUS_CHANGED
      ) {
        return 'WALLET';
      }
      return 'SYSTEM';
    };

    // Transform notifications to match frontend interface
    const transformedNotifications = notifications.map((notification) => ({
      id: notification.id,
      title: notification.title,
      body: notification.body || undefined,
      type: mapNotificationType(notification.type),
      isRead: notification.isRead,
      createdAt: notification.createdAt.toISOString(),
      data: notification.data ? (typeof notification.data === 'string' ? JSON.parse(notification.data) : notification.data) : undefined,
    }));

    return {
      data: transformedNotifications,
      total,
      page,
      pageSize,
    };
  }

  async markAsRead(userId: string, notificationId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    if (notification.userId !== userId) {
      throw new NotFoundException('Notification not found');
    }

    if (notification.isRead) {
      return notification;
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });
  }

  // Notification creation helpers for different events

  async notifyCampaignApplied(brandOwnerId: string, campaignTitle: string, creatorName: string, applicationId: string) {
    return this.createNotification(
      brandOwnerId,
      NotificationType.CAMPAIGN_APPLIED,
      'New Campaign Application',
      `${creatorName} applied to your campaign "${campaignTitle}"`,
      { applicationId, campaignTitle, creatorName },
    );
  }

  async notifyCampaignAccepted(creatorUserId: string, campaignTitle: string, brandName: string, applicationId: string) {
    return this.createNotification(
      creatorUserId,
      NotificationType.CAMPAIGN_ACCEPTED,
      'Campaign Application Accepted',
      `Your application to "${campaignTitle}" by ${brandName} has been accepted!`,
      { applicationId, campaignTitle, brandName },
    );
  }

  async notifyCampaignRejected(creatorUserId: string, campaignTitle: string, brandName: string, applicationId: string) {
    return this.createNotification(
      creatorUserId,
      NotificationType.CAMPAIGN_REJECTED,
      'Campaign Application Rejected',
      `Your application to "${campaignTitle}" by ${brandName} has been rejected.`,
      { applicationId, campaignTitle, brandName },
    );
  }

  async notifyDraftReviewed(creatorUserId: string, campaignTitle: string, action: 'approved' | 'revision_requested', taskId: string) {
    const type = action === 'approved'
      ? NotificationType.CONTENT_DRAFT_REVIEWED
      : NotificationType.CONTENT_DRAFT_REVIEWED;
    
    const title = action === 'approved'
      ? 'Draft Content Approved'
      : 'Draft Revision Requested';
    
    const body = action === 'approved'
      ? `Your draft content for "${campaignTitle}" has been approved. You can now post it live!`
      : `Your draft content for "${campaignTitle}" needs revision. Please check the feedback.`;

    return this.createNotification(
      creatorUserId,
      type,
      title,
      body,
      { taskId, campaignTitle, action },
    );
  }

  async notifyLiveReviewed(creatorUserId: string, campaignTitle: string, action: 'approved' | 'rejected' | 'revision_requested', taskId: string) {
    const type = NotificationType.CONTENT_LIVE_REVIEWED;
    
    const title = action === 'approved'
      ? 'Live Content Approved'
      : action === 'rejected'
      ? 'Live Content Rejected'
      : 'Live Content Revision Requested';
    
    const body = action === 'approved'
      ? `Your live content for "${campaignTitle}" has been approved! Reward has been credited to your wallet.`
      : action === 'rejected'
      ? `Your live content for "${campaignTitle}" has been rejected. Please check the feedback.`
      : `Your live content for "${campaignTitle}" needs revision. Please check the feedback.`;

    return this.createNotification(
      creatorUserId,
      type,
      title,
      body,
      { taskId, campaignTitle, action },
    );
  }

  async notifyRewardReceived(creatorUserId: string, amount: number, campaignTitle: string, taskId: string) {
    return this.createNotification(
      creatorUserId,
      NotificationType.WALLET_REWARD_RECEIVED,
      'Reward Received',
      `You received Rp ${amount.toLocaleString('id-ID')} for completing "${campaignTitle}"`,
      { amount, campaignTitle, taskId },
    );
  }

  async notifyWithdrawalStatusChanged(creatorUserId: string, status: 'approved' | 'rejected', amount: number, reason?: string) {
    const type = NotificationType.WITHDRAWAL_STATUS_CHANGED;
    
    const title = status === 'approved'
      ? 'Withdrawal Approved'
      : 'Withdrawal Rejected';
    
    const body = status === 'approved'
      ? `Your withdrawal request of Rp ${amount.toLocaleString('id-ID')} has been approved and processed.`
      : `Your withdrawal request of Rp ${amount.toLocaleString('id-ID')} has been rejected.${reason ? ` Reason: ${reason}` : ''}`;

    return this.createNotification(
      creatorUserId,
      type,
      title,
      body,
      { status, amount, reason },
    );
  }

  async notifyCampaignInvitation(creatorUserId: string, campaignTitle: string, brandName: string, applicationId: string, message?: string) {
    const body = message
      ? `${brandName} invited you to their campaign "${campaignTitle}". ${message}`
      : `${brandName} invited you to their campaign "${campaignTitle}"`;

    return this.createNotification(
      creatorUserId,
      NotificationType.CAMPAIGN_INVITATION,
      'Campaign Invitation',
      body,
      { applicationId, campaignTitle, brandName, message },
    );
  }
}

