import { Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

export interface FinancialOperationLog {
  requestId?: string;
  userId: string;
  operation: string;
  amount?: number;
  brandId?: string;
  creatorId?: string;
  campaignId?: string;
  taskId?: string;
  topUpId?: string;
  withdrawalId?: string;
  status: 'success' | 'failure';
  error?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class FinancialLoggerService {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(FinancialLoggerService.name);
  }

  logTopUpApproval(data: {
    requestId?: string;
    adminUserId: string;
    topUpId: string;
    brandId: string;
    amount: number;
    status: 'success' | 'failure';
    error?: string;
  }) {
    this.logger.info({
      requestId: data.requestId,
      userId: data.adminUserId,
      operation: 'approve_topup',
      amount: data.amount,
      brandId: data.brandId,
      topUpId: data.topUpId,
      status: data.status,
      error: data.error,
      event: 'financial_operation',
    }, `Top-up approved: ${data.topUpId} - ${data.amount}`);
  }

  logWithdrawalApproval(data: {
    requestId?: string;
    adminUserId: string;
    withdrawalId: string;
    creatorId: string;
    amount: number;
    status: 'success' | 'failure';
    error?: string;
  }) {
    this.logger.info({
      requestId: data.requestId,
      userId: data.adminUserId,
      operation: 'approve_withdrawal',
      amount: data.amount,
      creatorId: data.creatorId,
      withdrawalId: data.withdrawalId,
      status: data.status,
      error: data.error,
      event: 'financial_operation',
    }, `Withdrawal approved: ${data.withdrawalId} - ${data.amount}`);
  }

  logFundLock(data: {
    requestId?: string;
    userId: string;
    brandId: string;
    campaignId: string;
    amount: number;
    status: 'success' | 'failure';
    error?: string;
  }) {
    this.logger.info({
      requestId: data.requestId,
      userId: data.userId,
      operation: 'lock_funds',
      amount: data.amount,
      brandId: data.brandId,
      campaignId: data.campaignId,
      status: data.status,
      error: data.error,
      event: 'financial_operation',
    }, `Funds locked: Campaign ${data.campaignId} - ${data.amount}`);
  }

  logFundUnlock(data: {
    requestId?: string;
    userId: string;
    brandId: string;
    campaignId: string;
    amount: number;
    status: 'success' | 'failure';
    error?: string;
  }) {
    this.logger.info({
      requestId: data.requestId,
      userId: data.userId,
      operation: 'unlock_funds',
      amount: data.amount,
      brandId: data.brandId,
      campaignId: data.campaignId,
      status: data.status,
      error: data.error,
      event: 'financial_operation',
    }, `Funds unlocked: Campaign ${data.campaignId} - ${data.amount}`);
  }

  logPayoutReward(data: {
    requestId?: string;
    userId: string;
    brandId: string;
    creatorId: string;
    campaignId: string;
    taskId: string;
    amount: number;
    status: 'success' | 'failure';
    error?: string;
  }) {
    this.logger.info({
      requestId: data.requestId,
      userId: data.userId,
      operation: 'payout_reward',
      amount: data.amount,
      brandId: data.brandId,
      creatorId: data.creatorId,
      campaignId: data.campaignId,
      taskId: data.taskId,
      status: data.status,
      error: data.error,
      event: 'financial_operation',
    }, `Payout reward: Task ${data.taskId} - ${data.amount}`);
  }

  logCampaignComplete(data: {
    requestId?: string;
    userId: string;
    brandId: string;
    campaignId: string;
    totalPaidOut: number;
    remainingUnlocked: number;
    status: 'success' | 'failure';
    error?: string;
  }) {
    this.logger.info({
      requestId: data.requestId,
      userId: data.userId,
      operation: 'complete_campaign',
      brandId: data.brandId,
      campaignId: data.campaignId,
      totalPaidOut: data.totalPaidOut,
      remainingUnlocked: data.remainingUnlocked,
      status: data.status,
      error: data.error,
      event: 'financial_operation',
    }, `Campaign completed: ${data.campaignId} - Paid: ${data.totalPaidOut}, Unlocked: ${data.remainingUnlocked}`);
  }
}

