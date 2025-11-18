import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  TopUpStatus,
  BrandWalletTransactionType,
  CreatorWalletTransactionType,
  WithdrawalStatus,
} from '@prisma/client';

describe('WalletService', () => {
  let service: WalletService;
  let prisma: PrismaService;
  let notificationsService: NotificationsService;

  const mockPrismaService = {
    brand: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    creator: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    brandTopUpRequest: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    withdrawalRequest: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    brandWalletTransaction: {
      create: jest.fn(),
    },
    creatorWalletTransaction: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockNotificationsService = {
    notifyWithdrawalStatusChanged: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WalletService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: NotificationsService,
          useValue: mockNotificationsService,
        },
      ],
    }).compile();

    service = module.get<WalletService>(WalletService);
    prisma = module.get<PrismaService>(PrismaService);
    notificationsService = module.get<NotificationsService>(NotificationsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('approveTopUp', () => {
    const adminUserId = 'admin-123';
    const topUpId = 'topup-123';
    const brandId = 'brand-123';
    const amount = 1000000;

    const mockTopUp = {
      id: topUpId,
      brandId,
      amount,
      status: TopUpStatus.PENDING,
      brand: {
        id: brandId,
        availableBalance: 0,
        lockedBalance: 0,
      },
    };

    const mockBrand = {
      id: brandId,
      availableBalance: 0,
      lockedBalance: 0,
    };

    it('should approve top-up successfully', async () => {
      mockPrismaService.brandTopUpRequest.findUnique.mockResolvedValue(mockTopUp);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        const tx = {
          brand: {
            findUnique: jest.fn().mockResolvedValue(mockBrand),
            update: jest.fn().mockResolvedValue({
              ...mockBrand,
              availableBalance: amount,
            }),
          },
          brandWalletTransaction: {
            create: jest.fn().mockResolvedValue({
              id: 'tx-123',
              type: BrandWalletTransactionType.TOP_UP,
              amount,
            }),
          },
          brandTopUpRequest: {
            update: jest.fn().mockResolvedValue({
              ...mockTopUp,
              status: TopUpStatus.APPROVED,
            }),
          },
        };
        return callback(tx);
      });

      const result = await service.approveTopUp(adminUserId, topUpId);

      expect(result.brand.availableBalance).toBe(amount);
      expect(result.topUp.status).toBe(TopUpStatus.APPROVED);
      expect(mockPrismaService.brandTopUpRequest.findUnique).toHaveBeenCalledWith({
        where: { id: topUpId },
        include: { brand: true },
      });
    });

    it('should throw NotFoundException if top-up not found', async () => {
      mockPrismaService.brandTopUpRequest.findUnique.mockResolvedValue(null);

      await expect(service.approveTopUp(adminUserId, topUpId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if top-up not PENDING', async () => {
      mockPrismaService.brandTopUpRequest.findUnique.mockResolvedValue({
        ...mockTopUp,
        status: TopUpStatus.APPROVED,
      });

      await expect(service.approveTopUp(adminUserId, topUpId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('rejectTopUp', () => {
    const adminUserId = 'admin-123';
    const topUpId = 'topup-123';
    const mockTopUp = {
      id: topUpId,
      status: TopUpStatus.PENDING,
    };

    it('should reject top-up successfully', async () => {
      mockPrismaService.brandTopUpRequest.findUnique.mockResolvedValue(mockTopUp);
      mockPrismaService.brandTopUpRequest.update.mockResolvedValue({
        ...mockTopUp,
        status: TopUpStatus.REJECTED,
      });

      const result = await service.rejectTopUp(adminUserId, topUpId, {
        reason: 'Invalid proof',
      });

      expect(result.status).toBe(TopUpStatus.REJECTED);
      expect(mockPrismaService.brandTopUpRequest.update).toHaveBeenCalled();
    });
  });

  describe('lockFundsForCampaign', () => {
    const brandId = 'brand-123';
    const campaignId = 'campaign-123';
    const amount = 500000;
    const userId = 'user-123';

    const mockBrand = {
      id: brandId,
      availableBalance: 1000000,
      lockedBalance: 0,
    };

    it('should lock funds successfully', async () => {
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        const tx = {
          brand: {
            findUnique: jest.fn().mockResolvedValue(mockBrand),
            update: jest.fn().mockResolvedValue({
              ...mockBrand,
              availableBalance: mockBrand.availableBalance - amount,
              lockedBalance: amount,
            }),
          },
          brandWalletTransaction: {
            create: jest.fn().mockResolvedValue({
              id: 'tx-123',
              type: BrandWalletTransactionType.LOCK_FUNDS,
              amount,
            }),
          },
        };
        return callback(tx);
      });

      const result = await service.lockFundsForCampaign(
        brandId,
        campaignId,
        amount,
        userId,
      );

      expect(result.brand.lockedBalance).toBe(amount);
      expect(result.brand.availableBalance).toBe(mockBrand.availableBalance - amount);
    });

    it('should throw BadRequestException if insufficient balance', async () => {
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        const tx = {
          brand: {
            findUnique: jest.fn().mockResolvedValue({
              ...mockBrand,
              availableBalance: 100000, // Less than amount
            }),
          },
        };
        return callback(tx);
      });

      await expect(
        service.lockFundsForCampaign(brandId, campaignId, amount, userId),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('unlockRemainingFunds', () => {
    const brandId = 'brand-123';
    const campaignId = 'campaign-123';
    const amount = 200000;
    const userId = 'user-123';

    const mockBrand = {
      id: brandId,
      availableBalance: 0,
      lockedBalance: 500000,
    };

    it('should unlock funds successfully', async () => {
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        const tx = {
          brand: {
            findUnique: jest.fn().mockResolvedValue(mockBrand),
            update: jest.fn().mockResolvedValue({
              ...mockBrand,
              availableBalance: amount,
              lockedBalance: mockBrand.lockedBalance - amount,
            }),
          },
          brandWalletTransaction: {
            create: jest.fn().mockResolvedValue({
              id: 'tx-123',
              type: BrandWalletTransactionType.UNLOCK_FUNDS,
              amount,
            }),
          },
        };
        return callback(tx);
      });

      const result = await service.unlockRemainingFunds(
        brandId,
        campaignId,
        amount,
        userId,
      );

      expect(result.brand.availableBalance).toBe(amount);
      expect(result.brand.lockedBalance).toBe(mockBrand.lockedBalance - amount);
    });
  });

  describe('payoutToCreator', () => {
    const brandId = 'brand-123';
    const creatorId = 'creator-123';
    const campaignId = 'campaign-123';
    const taskId = 'task-123';
    const amount = 50000;
    const userId = 'user-123';

    const mockBrand = {
      id: brandId,
      lockedBalance: 500000,
    };

    const mockCreator = {
      id: creatorId,
      walletBalance: 0,
      lifetimeEarnings: 0,
    };

    it('should payout to creator successfully', async () => {
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        const tx = {
          brand: {
            findUnique: jest.fn().mockResolvedValue(mockBrand),
            update: jest.fn().mockResolvedValue({
              ...mockBrand,
              lockedBalance: mockBrand.lockedBalance - amount,
            }),
          },
          creator: {
            findUnique: jest.fn().mockResolvedValue(mockCreator),
            update: jest.fn().mockResolvedValue({
              ...mockCreator,
              walletBalance: amount,
              lifetimeEarnings: amount,
            }),
          },
          brandWalletTransaction: {
            create: jest.fn().mockResolvedValue({
              id: 'tx-brand-123',
              type: BrandWalletTransactionType.PAYOUT_TO_CREATOR,
              amount: -amount,
            }),
          },
          creatorWalletTransaction: {
            create: jest.fn().mockResolvedValue({
              id: 'tx-creator-123',
              type: CreatorWalletTransactionType.CAMPAIGN_REWARD,
              amount,
            }),
          },
        };
        return callback(tx);
      });

      const result = await service.payoutToCreator(
        brandId,
        creatorId,
        campaignId,
        taskId,
        amount,
        userId,
      );

      expect(result.creator.walletBalance).toBe(amount);
      expect(result.creator.lifetimeEarnings).toBe(amount);
      expect(result.brand.lockedBalance).toBe(mockBrand.lockedBalance - amount);
    });

    it('should throw BadRequestException if insufficient locked balance', async () => {
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        const tx = {
          brand: {
            findUnique: jest.fn().mockResolvedValue({
              ...mockBrand,
              lockedBalance: 10000, // Less than amount
            }),
          },
          creator: {
            findUnique: jest.fn().mockResolvedValue(mockCreator),
          },
        };
        return callback(tx);
      });

      await expect(
        service.payoutToCreator(brandId, creatorId, campaignId, taskId, amount, userId),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('approveWithdrawal', () => {
    const adminUserId = 'admin-123';
    const withdrawalId = 'withdrawal-123';
    const creatorId = 'creator-123';
    const amount = 100000;

    const mockWithdrawal = {
      id: withdrawalId,
      creatorId,
      amount,
      status: WithdrawalStatus.PENDING,
      creator: {
        id: creatorId,
        userId: 'user-123',
        walletBalance: 200000,
      },
    };

    const mockCreator = {
      id: creatorId,
      walletBalance: 200000,
    };

    it('should approve withdrawal successfully', async () => {
      mockPrismaService.withdrawalRequest.findUnique.mockResolvedValue({
        ...mockWithdrawal,
        creator: {
          ...mockWithdrawal.creator,
          user: { id: 'user-123' },
        },
      });

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        const tx = {
          creator: {
            findUnique: jest.fn().mockResolvedValue(mockCreator),
            update: jest.fn().mockResolvedValue({
              ...mockCreator,
              walletBalance: mockCreator.walletBalance - amount,
            }),
          },
          creatorWalletTransaction: {
            create: jest.fn().mockResolvedValue({
              id: 'tx-123',
              type: CreatorWalletTransactionType.WITHDRAWAL,
              amount: -amount,
            }),
          },
          withdrawalRequest: {
            update: jest.fn().mockResolvedValue({
              ...mockWithdrawal,
              status: WithdrawalStatus.APPROVED,
            }),
          },
        };
        return callback(tx);
      });

      const result = await service.approveWithdrawal(adminUserId, withdrawalId);

      expect(result.withdrawal.status).toBe(WithdrawalStatus.APPROVED);
      expect(result.creator.walletBalance).toBe(mockCreator.walletBalance - amount);
    });

    it('should throw BadRequestException if insufficient balance', async () => {
      mockPrismaService.withdrawalRequest.findUnique.mockResolvedValue({
        ...mockWithdrawal,
        creator: {
          ...mockWithdrawal.creator,
          walletBalance: 50000, // Less than amount
          user: { id: 'user-123' },
        },
      });

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        const tx = {
          creator: {
            findUnique: jest.fn().mockResolvedValue({
              ...mockCreator,
              walletBalance: 50000,
            }),
          },
        };
        return callback(tx);
      });

      await expect(
        service.approveWithdrawal(adminUserId, withdrawalId),
      ).rejects.toThrow(BadRequestException);
    });
  });
});

