import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { IdempotencyService, IdempotencyStatus } from '../common/services/idempotency.service';
import { FinancialLoggerService } from '../common/services/financial-logger.service';
import { TopUpRequestDto } from './dto/topup-request.dto';
import { BrandTransactionQueryDto, CreatorTransactionQueryDto } from './dto/transaction-query.dto';
import { AdminTopUpQueryDto } from './dto/admin-topup-query.dto';
import { RejectTopUpDto } from './dto/reject-topup.dto';
import { WithdrawalRequestDto } from './dto/withdrawal-request.dto';
import { AdminWithdrawalQueryDto } from './dto/admin-withdrawal-query.dto';
import { RejectWithdrawalDto } from './dto/reject-withdrawal.dto';
import {
  TopUpStatus,
  BrandWalletTransactionType,
  CreatorWalletTransactionType,
  WithdrawalStatus,
} from '@prisma/client';

@Injectable()
export class WalletService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
    private idempotencyService: IdempotencyService,
    private financialLogger: FinancialLoggerService,
  ) {}

  async requestTopUp(userId: string, dto: TopUpRequestDto) {
    // Get brand
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    // Validate amount
    if (dto.amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    // Create top-up request
    const topUpRequest = await this.prisma.brandTopUpRequest.create({
      data: {
        brandId: brand.id,
        amount: dto.amount,
        proofImageUrl: dto.proofImageUrl,
        status: TopUpStatus.PENDING,
      },
      include: {
        brand: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return topUpRequest;
  }

  async getBrandWalletSummary(userId: string) {
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    return {
      availableBalance: brand.availableBalance,
      lockedBalance: brand.lockedBalance,
    };
  }

  async getBrandTransactions(userId: string, query: BrandTransactionQueryDto) {
    // Get brand
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    const page = query.page || 1;
    const limit = query.limit || query.pageSize || 20;
    const skip = (page - 1) * limit;

    const where: any = {
      brandId: brand.id,
    };

    if (query.type) {
      where.type = query.type;
    }

    const [transactions, total] = await Promise.all([
      this.prisma.brandWalletTransaction.findMany({
        where,
        include: {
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
        skip,
        take: limit,
      }),
      this.prisma.brandWalletTransaction.count({ where }),
    ]);

    return {
      data: transactions,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getBrandTopUpRequests(userId: string, query: { status?: TopUpStatus; page?: number; limit?: number }) {
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: any = {
      brandId: brand.id,
    };

    if (query.status) {
      where.status = query.status;
    }

    const [topUps, total] = await Promise.all([
      this.prisma.brandTopUpRequest.findMany({
        where,
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.brandTopUpRequest.count({ where }),
    ]);

    return {
      data: topUps,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getTopUpRequests(query: AdminTopUpQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.status) {
      where.status = query.status;
    }

    const [topUps, total] = await Promise.all([
      this.prisma.brandTopUpRequest.findMany({
        where,
        include: {
          brand: {
            select: {
              id: true,
              name: true,
              owner: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
          processedByAdmin: {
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
      this.prisma.brandTopUpRequest.count({ where }),
    ]);

    return {
      data: topUps,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async approveTopUp(adminUserId: string, topUpId: string, idempotencyKey?: string, requestId?: string) {
    // Check idempotency if key provided
    if (idempotencyKey) {
      const check = await this.idempotencyService.checkIdempotencyKey(idempotencyKey);
      if (check.exists) {
        if (check.status === IdempotencyStatus.COMPLETED) {
          throw new ConflictException({
            message: 'This operation has already been completed',
            previousResponse: check.response,
          });
        } else if (check.status === IdempotencyStatus.STARTED) {
          throw new ConflictException(
            'An operation with this idempotency key is already in progress',
          );
        }
      }
    }

    // Get top-up request
    const topUp = await this.prisma.brandTopUpRequest.findUnique({
      where: { id: topUpId },
      include: {
        brand: true,
      },
    });

    if (!topUp) {
      throw new NotFoundException('Top-up request not found');
    }

    if (topUp.status !== TopUpStatus.PENDING) {
      throw new BadRequestException(
        `Cannot approve top-up request with status ${topUp.status}. Only PENDING requests can be approved.`,
      );
    }

    // Create idempotency key if provided
    let idempotencyKeyId: string | null = null;
    if (idempotencyKey) {
      try {
        const created = await this.idempotencyService.createIdempotencyKey(
          idempotencyKey,
          'TOPUP_APPROVE',
        );
        idempotencyKeyId = created.id;
      } catch (error) {
        if (error instanceof ConflictException) {
          throw error;
        }
        // If creation fails for other reasons, continue without idempotency
      }
    }

    // Approve top-up in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Lock brand row for update
      const brand = await tx.brand.findUnique({
        where: { id: topUp.brandId },
      });

      if (!brand) {
        throw new NotFoundException('Brand not found');
      }

      // Update brand balance
      const updatedBrand = await tx.brand.update({
        where: { id: topUp.brandId },
        data: {
          availableBalance: {
            increment: topUp.amount,
          },
        },
      });

      // Create wallet transaction
      const transaction = await tx.brandWalletTransaction.create({
        data: {
          brandId: topUp.brandId,
          type: BrandWalletTransactionType.TOP_UP,
          amount: topUp.amount,
          description: `Top-up request approved`,
          performedByUserId: adminUserId,
          relatedCampaignId: null,
          relatedCreatorId: null,
          idempotencyKeyId: idempotencyKeyId,
        },
      });

      // Update top-up request status
      const updatedTopUp = await tx.brandTopUpRequest.update({
        where: { id: topUpId },
        data: {
          status: TopUpStatus.APPROVED,
          processedByAdminId: adminUserId,
          processedAt: new Date(),
          idempotencyKeyId: idempotencyKeyId,
        },
      });

      return {
        topUp: updatedTopUp,
        transaction,
        brand: updatedBrand,
      };
    });

    // Mark idempotency as completed
    if (idempotencyKey) {
      await this.idempotencyService.completeIdempotencyKey(idempotencyKey, result);
    }

    // Log financial operation
    this.financialLogger.logTopUpApproval({
      requestId,
      adminUserId,
      topUpId,
      brandId: topUp.brandId,
      amount: topUp.amount,
      status: 'success',
    });

    return result;
  }

  async rejectTopUp(adminUserId: string, topUpId: string, dto: RejectTopUpDto) {
    // Get top-up request
    const topUp = await this.prisma.brandTopUpRequest.findUnique({
      where: { id: topUpId },
    });

    if (!topUp) {
      throw new NotFoundException('Top-up request not found');
    }

    if (topUp.status !== TopUpStatus.PENDING) {
      throw new BadRequestException(
        `Cannot reject top-up request with status ${topUp.status}. Only PENDING requests can be rejected.`,
      );
    }

    // Update top-up request status
    const updatedTopUp = await this.prisma.brandTopUpRequest.update({
      where: { id: topUpId },
      data: {
        status: TopUpStatus.REJECTED,
        processedByAdminId: adminUserId,
        processedAt: new Date(),
        meta: dto.reason ? { rejectReason: dto.reason } : undefined,
      },
    });

    return updatedTopUp;
  }

  async lockFundsForCampaign(
    brandId: string,
    campaignId: string,
    amount: number,
    performedByUserId: string,
    idempotencyKey?: string,
    requestId?: string,
  ) {
    // Check idempotency if key provided
    if (idempotencyKey) {
      const check = await this.idempotencyService.checkIdempotencyKey(idempotencyKey);
      if (check.exists) {
        if (check.status === IdempotencyStatus.COMPLETED) {
          throw new ConflictException({
            message: 'This operation has already been completed',
            previousResponse: check.response,
          });
        } else if (check.status === IdempotencyStatus.STARTED) {
          throw new ConflictException(
            'An operation with this idempotency key is already in progress',
          );
        }
      }
    }

    // Create idempotency key if provided
    let idempotencyKeyId: string | null = null;
    if (idempotencyKey) {
      try {
        const created = await this.idempotencyService.createIdempotencyKey(
          idempotencyKey,
          'CAMPAIGN_PUBLISH',
        );
        idempotencyKeyId = created.id;
      } catch (error) {
        if (error instanceof ConflictException) {
          throw error;
        }
      }
    }

    // Lock funds in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Lock brand row for update
      const brand = await tx.brand.findUnique({
        where: { id: brandId },
      });

      if (!brand) {
        throw new NotFoundException('Brand not found');
      }

      // Check available balance
      if (brand.availableBalance < amount) {
        throw new BadRequestException(
          `Insufficient balance. Available: ${brand.availableBalance}, Required: ${amount}`,
        );
      }

      // Update brand balances
      const updatedBrand = await tx.brand.update({
        where: { id: brandId },
        data: {
          availableBalance: {
            decrement: amount,
          },
          lockedBalance: {
            increment: amount,
          },
        },
      });

      // Create wallet transaction
      const transaction = await tx.brandWalletTransaction.create({
        data: {
          brandId: brandId,
          type: BrandWalletTransactionType.LOCK_FUNDS,
          amount: amount,
          description: `Funds locked for campaign`,
          relatedCampaignId: campaignId,
          performedByUserId: performedByUserId,
          idempotencyKeyId: idempotencyKeyId,
        },
      });

      return {
        brand: updatedBrand,
        transaction,
      };
    });

    // Mark idempotency as completed
    if (idempotencyKey) {
      await this.idempotencyService.completeIdempotencyKey(idempotencyKey, result);
    }

    // Log financial operation
    this.financialLogger.logFundLock({
      requestId,
      userId: performedByUserId,
      brandId,
      campaignId,
      amount,
      status: 'success',
    });

    return result;
  }

  async unlockRemainingFunds(
    brandId: string,
    campaignId: string,
    amount: number,
    performedByUserId: string,
  ) {
    // Unlock funds in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Lock brand row for update
      const brand = await tx.brand.findUnique({
        where: { id: brandId },
      });

      if (!brand) {
        throw new NotFoundException('Brand not found');
      }

      // Validate locked balance
      if (brand.lockedBalance < amount) {
        throw new BadRequestException(
          `Cannot unlock more than locked balance. Locked: ${brand.lockedBalance}, Requested: ${amount}`,
        );
      }

      // Update brand balances
      const updatedBrand = await tx.brand.update({
        where: { id: brandId },
        data: {
          availableBalance: {
            increment: amount,
          },
          lockedBalance: {
            decrement: amount,
          },
        },
      });

      // Create wallet transaction
      const transaction = await tx.brandWalletTransaction.create({
        data: {
          brandId: brandId,
          type: BrandWalletTransactionType.UNLOCK_FUNDS,
          amount: amount,
          description: `Remaining funds unlocked for campaign`,
          relatedCampaignId: campaignId,
          performedByUserId: performedByUserId,
        },
      });

      return {
        brand: updatedBrand,
        transaction,
      };
    });

    return result;
  }

  async payoutToCreator(
    brandId: string,
    creatorId: string,
    campaignId: string,
    taskId: string,
    amount: number,
    performedByUserId: string,
    idempotencyKey?: string,
    requestId?: string,
  ) {
    // Check idempotency if key provided
    if (idempotencyKey) {
      const check = await this.idempotencyService.checkIdempotencyKey(idempotencyKey);
      if (check.exists) {
        if (check.status === IdempotencyStatus.COMPLETED) {
          throw new ConflictException({
            message: 'This operation has already been completed',
            previousResponse: check.response,
          });
        } else if (check.status === IdempotencyStatus.STARTED) {
          throw new ConflictException(
            'An operation with this idempotency key is already in progress',
          );
        }
      }
    }

    // Create idempotency key if provided
    let idempotencyKeyId: string | null = null;
    if (idempotencyKey) {
      try {
        const created = await this.idempotencyService.createIdempotencyKey(
          idempotencyKey,
          'PAYOUT_REWARD',
        );
        idempotencyKeyId = created.id;
      } catch (error) {
        if (error instanceof ConflictException) {
          throw error;
        }
      }
    }

    // Payout in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Lock brand row for update
      const brand = await tx.brand.findUnique({
        where: { id: brandId },
      });

      if (!brand) {
        throw new NotFoundException('Brand not found');
      }

      // Lock creator row for update
      const creator = await tx.creator.findUnique({
        where: { id: creatorId },
      });

      if (!creator) {
        throw new NotFoundException('Creator not found');
      }

      // Validate locked balance
      if (brand.lockedBalance < amount) {
        throw new BadRequestException(
          `Insufficient locked balance. Locked: ${brand.lockedBalance}, Required: ${amount}`,
        );
      }

      // Update brand locked balance
      const updatedBrand = await tx.brand.update({
        where: { id: brandId },
        data: {
          lockedBalance: {
            decrement: amount,
          },
        },
      });

      // Update creator wallet balance
      const updatedCreator = await tx.creator.update({
        where: { id: creatorId },
        data: {
          walletBalance: {
            increment: amount,
          },
          lifetimeEarnings: {
            increment: amount,
          },
        },
      });

      // Create brand wallet transaction
      const brandTransaction = await tx.brandWalletTransaction.create({
        data: {
          brandId: brandId,
          type: BrandWalletTransactionType.PAYOUT_TO_CREATOR,
          amount: -amount, // Negative for payout
          description: `Payout to creator for campaign`,
          relatedCampaignId: campaignId,
          relatedCreatorId: creatorId,
          performedByUserId: performedByUserId,
          idempotencyKeyId: idempotencyKeyId,
        },
      });

      // Create creator wallet transaction
      const creatorTransaction = await tx.creatorWalletTransaction.create({
        data: {
          creatorId: creatorId,
          type: CreatorWalletTransactionType.CAMPAIGN_REWARD,
          amount: amount,
          description: `Campaign reward`,
          relatedCampaignId: campaignId,
          relatedTaskId: taskId,
          performedByUserId: performedByUserId,
          idempotencyKeyId: idempotencyKeyId,
        },
      });

      return {
        brand: updatedBrand,
        creator: updatedCreator,
        brandTransaction,
        creatorTransaction,
      };
    });

    // Mark idempotency as completed
    if (idempotencyKey) {
      await this.idempotencyService.completeIdempotencyKey(idempotencyKey, result);
    }

    // Log financial operation
    this.financialLogger.logPayoutReward({
      requestId,
      userId: performedByUserId,
      brandId,
      creatorId,
      campaignId,
      taskId,
      amount,
      status: 'success',
    });

    return result;
  }

  async getCreatorWalletSummary(userId: string) {
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    return {
      walletBalance: creator.walletBalance,
      pendingEarnings: creator.pendingEarnings,
      lifetimeEarnings: creator.lifetimeEarnings || 0,
    };
  }

  async getCreatorTransactions(userId: string, query: CreatorTransactionQueryDto) {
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

    if (query.type) {
      where.type = query.type;
    }

    const [transactions, total] = await Promise.all([
      this.prisma.creatorWalletTransaction.findMany({
        where,
        include: {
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
        skip,
        take: limit,
      }),
      this.prisma.creatorWalletTransaction.count({ where }),
    ]);

    return {
      data: transactions.map((t) => ({
        id: t.id,
        type: t.type,
        amount: t.amount,
        description: t.description,
        relatedCampaignId: t.relatedCampaignId,
        relatedTaskId: t.relatedTaskId,
        createdAt: t.createdAt.toISOString(),
      })),
      total,
      page,
      pageSize: limit,
    };
  }

  async getCreatorWallet(userId: string, query: CreatorTransactionQueryDto) {
    // Get creator
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {
      creatorId: creator.id,
    };

    if (query.type) {
      where.type = query.type;
    }

    const [transactions, total] = await Promise.all([
      this.prisma.creatorWalletTransaction.findMany({
        where,
        include: {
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
        skip,
        take: limit,
      }),
      this.prisma.creatorWalletTransaction.count({ where }),
    ]);

    return {
      balance: creator.walletBalance,
      pendingEarnings: creator.pendingEarnings,
      lifetimeEarnings: creator.lifetimeEarnings,
      transactions: {
        data: transactions,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    };
  }

  async getCreatorWithdrawalRequests(userId: string, query: { status?: WithdrawalStatus; page?: number; limit?: number; pageSize?: number }) {
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: any = {
      creatorId: creator.id,
    };

    if (query.status) {
      where.status = query.status;
    }

    const [withdrawals, total] = await Promise.all([
      this.prisma.withdrawalRequest.findMany({
        where,
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prisma.withdrawalRequest.count({ where }),
    ]);

    return {
      data: withdrawals.map((w) => ({
        id: w.id,
        amount: w.amount,
        status: w.status,
        createdAt: w.createdAt.toISOString(),
        processedAt: w.processedAt?.toISOString(),
      })),
      total,
      page,
      pageSize: limit,
    };
  }

  async requestWithdrawal(userId: string, dto: WithdrawalRequestDto) {
    // Get creator
    const creator = await this.prisma.creator.findUnique({
      where: { userId },
      include: {
        user: true,
      },
    });

    if (!creator) {
      throw new NotFoundException('Creator profile not found');
    }

    // Validate amount
    const minWithdraw = 50000; // Minimum withdrawal amount
    if (dto.amount < minWithdraw) {
      throw new BadRequestException(`Minimum withdrawal amount is ${minWithdraw}`);
    }

    if (dto.amount > creator.walletBalance) {
      throw new BadRequestException(
        `Insufficient balance. Available: ${creator.walletBalance}, Requested: ${dto.amount}`,
      );
    }

    // Check if creator has bank info
    if (!creator.bankAccountName || !creator.bankAccountNumber || !creator.bankName) {
      throw new BadRequestException('Bank account information is required. Please update your bank details first.');
    }

    // Create withdrawal request
    const withdrawalRequest = await this.prisma.withdrawalRequest.create({
      data: {
        creatorId: creator.id,
        amount: dto.amount,
        status: WithdrawalStatus.PENDING,
        bankAccountName: creator.bankAccountName,
        bankAccountNumber: creator.bankAccountNumber,
        bankName: creator.bankName,
      },
      include: {
        creator: {
          select: {
            id: true,
            displayName: true,
          },
        },
      },
    });

    return withdrawalRequest;
  }

  async getWithdrawalRequests(query: AdminWithdrawalQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.status) {
      where.status = query.status;
    }

    const [withdrawals, total] = await Promise.all([
      this.prisma.withdrawalRequest.findMany({
        where,
        include: {
          creator: {
            select: {
              id: true,
              displayName: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
          processedByAdmin: {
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
      this.prisma.withdrawalRequest.count({ where }),
    ]);

    return {
      data: withdrawals,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async approveWithdrawal(adminUserId: string, withdrawalId: string, externalRef?: string, idempotencyKey?: string, requestId?: string) {
    // Check idempotency if key provided
    if (idempotencyKey) {
      const check = await this.idempotencyService.checkIdempotencyKey(idempotencyKey);
      if (check.exists) {
        if (check.status === IdempotencyStatus.COMPLETED) {
          throw new ConflictException({
            message: 'This operation has already been completed',
            previousResponse: check.response,
          });
        } else if (check.status === IdempotencyStatus.STARTED) {
          throw new ConflictException(
            'An operation with this idempotency key is already in progress',
          );
        }
      }
    }

    // Get withdrawal request
    const withdrawal = await this.prisma.withdrawalRequest.findUnique({
      where: { id: withdrawalId },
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
      },
    });

    if (!withdrawal) {
      throw new NotFoundException('Withdrawal request not found');
    }

    if (withdrawal.status !== WithdrawalStatus.PENDING) {
      throw new BadRequestException(
        `Cannot approve withdrawal request with status ${withdrawal.status}. Only PENDING requests can be approved.`,
      );
    }

    // Create idempotency key if provided
    let idempotencyKeyId: string | null = null;
    if (idempotencyKey) {
      try {
        const created = await this.idempotencyService.createIdempotencyKey(
          idempotencyKey,
          'WITHDRAWAL_APPROVE',
        );
        idempotencyKeyId = created.id;
      } catch (error) {
        if (error instanceof ConflictException) {
          throw error;
        }
      }
    }

    // Approve withdrawal in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Lock creator row for update
      const creator = await tx.creator.findUnique({
        where: { id: withdrawal.creatorId },
      });

      if (!creator) {
        throw new NotFoundException('Creator not found');
      }

      // Validate balance
      if (creator.walletBalance < withdrawal.amount) {
        throw new BadRequestException(
          `Insufficient creator balance. Available: ${creator.walletBalance}, Required: ${withdrawal.amount}`,
        );
      }

      // Update creator wallet balance
      const updatedCreator = await tx.creator.update({
        where: { id: withdrawal.creatorId },
        data: {
          walletBalance: {
            decrement: withdrawal.amount,
          },
        },
      });

      // Create wallet transaction
      const transaction = await tx.creatorWalletTransaction.create({
        data: {
          creatorId: withdrawal.creatorId,
          type: CreatorWalletTransactionType.WITHDRAWAL,
          amount: -withdrawal.amount, // Negative for withdrawal
          description: `Withdrawal request approved`,
          performedByUserId: adminUserId,
          relatedCampaignId: null,
          relatedTaskId: null,
          idempotencyKeyId: idempotencyKeyId,
        },
      });

      // Update withdrawal request status
      const updatedWithdrawal = await tx.withdrawalRequest.update({
        where: { id: withdrawalId },
        data: {
          status: WithdrawalStatus.APPROVED,
          processedByAdminId: adminUserId,
          processedAt: new Date(),
          externalRef: externalRef,
          idempotencyKeyId: idempotencyKeyId,
        },
      });

      return {
        withdrawal: updatedWithdrawal,
        transaction,
        creator: updatedCreator,
      };
    });

    // Mark idempotency as completed
    if (idempotencyKey) {
      await this.idempotencyService.completeIdempotencyKey(idempotencyKey, result);
    }

    // Notify creator
    if (withdrawal.creator.user?.id) {
      await this.notificationsService.notifyWithdrawalStatusChanged(
        withdrawal.creator.user.id,
        'approved',
        withdrawal.amount,
      );
    }

    // Log financial operation
    this.financialLogger.logWithdrawalApproval({
      requestId,
      adminUserId,
      withdrawalId,
      creatorId: withdrawal.creatorId,
      amount: withdrawal.amount,
      status: 'success',
    });

    return result;
  }

  async rejectWithdrawal(adminUserId: string, withdrawalId: string, dto: RejectWithdrawalDto) {
    // Get withdrawal request
    const withdrawal = await this.prisma.withdrawalRequest.findUnique({
      where: { id: withdrawalId },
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
      },
    });

    if (!withdrawal) {
      throw new NotFoundException('Withdrawal request not found');
    }

    if (withdrawal.status !== WithdrawalStatus.PENDING) {
      throw new BadRequestException(
        `Cannot reject withdrawal request with status ${withdrawal.status}. Only PENDING requests can be rejected.`,
      );
    }

    // Update withdrawal request status
    const updatedWithdrawal = await this.prisma.withdrawalRequest.update({
      where: { id: withdrawalId },
      data: {
        status: WithdrawalStatus.REJECTED,
        processedByAdminId: adminUserId,
        processedAt: new Date(),
        meta: dto.reason ? { rejectReason: dto.reason } : undefined,
      },
    });

    // Notify creator
    if (withdrawal.creator.user?.id) {
      await this.notificationsService.notifyWithdrawalStatusChanged(
        withdrawal.creator.user.id,
        'rejected',
        withdrawal.amount,
        dto.reason,
      );
    }

    return updatedWithdrawal;
  }
}

