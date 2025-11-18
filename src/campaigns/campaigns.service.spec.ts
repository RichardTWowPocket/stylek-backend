import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { CampaignsService } from './campaigns.service';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { CampaignStatus, RewardType } from '@prisma/client';

describe('CampaignsService', () => {
  let service: CampaignsService;
  let prisma: PrismaService;
  let walletService: WalletService;

  const mockPrismaService = {
    brand: {
      findUnique: jest.fn(),
    },
    campaign: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    campaignDeliverable: {
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    creatorTask: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockWalletService = {
    lockFundsForCampaign: jest.fn(),
    unlockRemainingFunds: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: WalletService,
          useValue: mockWalletService,
        },
      ],
    }).compile();

    service = module.get<CampaignsService>(CampaignsService);
    prisma = module.get<PrismaService>(PrismaService);
    walletService = module.get<WalletService>(WalletService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('publishCampaign', () => {
    const userId = 'user-123';
    const brandId = 'brand-123';
    const campaignId = 'campaign-123';

    const mockBrand = {
      id: brandId,
      ownerId: userId,
      availableBalance: 1000000,
      lockedBalance: 0,
    };

    const mockCampaign = {
      id: campaignId,
      brandId,
      status: CampaignStatus.DRAFT,
      rewardType: RewardType.FREE_PRODUCT_PLUS_FEE,
      feePerCreator: 50000,
      slots: 10,
      deliverables: [
        {
          id: 'deliverable-1',
          deliverableType: 'INSTAGRAM_REELS',
          quantity: 1,
        },
      ],
    };

    it('should publish campaign and lock funds when reward type includes fee', async () => {
      mockPrismaService.brand.findUnique.mockResolvedValue(mockBrand);
      mockPrismaService.campaign.findUnique.mockResolvedValue(mockCampaign);
      mockPrismaService.campaign.update.mockResolvedValue({
        ...mockCampaign,
        status: CampaignStatus.OPEN,
      });
      mockWalletService.lockFundsForCampaign.mockResolvedValue({
        brand: { ...mockBrand, availableBalance: 500000, lockedBalance: 500000 },
        transaction: { id: 'tx-123' },
      });

      const totalToLock = mockCampaign.feePerCreator * mockCampaign.slots; // 500000

      const result = await service.publishCampaign(userId, campaignId);

      expect(result.status).toBe(CampaignStatus.OPEN);
      expect(mockWalletService.lockFundsForCampaign).toHaveBeenCalledWith(
        brandId,
        campaignId,
        totalToLock,
        userId,
      );
    });

    it('should publish campaign without locking funds when reward type is FREE_PRODUCT', async () => {
      const freeProductCampaign = {
        ...mockCampaign,
        rewardType: RewardType.FREE_PRODUCT,
        feePerCreator: null,
      };

      mockPrismaService.brand.findUnique.mockResolvedValue(mockBrand);
      mockPrismaService.campaign.findUnique.mockResolvedValue(freeProductCampaign);
      mockPrismaService.campaign.update.mockResolvedValue({
        ...freeProductCampaign,
        status: CampaignStatus.OPEN,
      });

      const result = await service.publishCampaign(userId, campaignId);

      expect(result.status).toBe(CampaignStatus.OPEN);
      expect(mockWalletService.lockFundsForCampaign).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if brand not found', async () => {
      mockPrismaService.brand.findUnique.mockResolvedValue(null);

      await expect(service.publishCampaign(userId, campaignId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if campaign does not belong to brand', async () => {
      const otherBrandCampaign = {
        ...mockCampaign,
        brandId: 'other-brand-123',
      };

      mockPrismaService.brand.findUnique.mockResolvedValue(mockBrand);
      mockPrismaService.campaign.findUnique.mockResolvedValue(otherBrandCampaign);

      await expect(service.publishCampaign(userId, campaignId)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw BadRequestException if campaign status is not DRAFT', async () => {
      const openCampaign = {
        ...mockCampaign,
        status: CampaignStatus.OPEN,
      };

      mockPrismaService.brand.findUnique.mockResolvedValue(mockBrand);
      mockPrismaService.campaign.findUnique.mockResolvedValue(openCampaign);

      await expect(service.publishCampaign(userId, campaignId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException if campaign has no deliverables', async () => {
      const campaignWithoutDeliverables = {
        ...mockCampaign,
        deliverables: [],
      };

      mockPrismaService.brand.findUnique.mockResolvedValue(mockBrand);
      mockPrismaService.campaign.findUnique.mockResolvedValue(campaignWithoutDeliverables);

      await expect(service.publishCampaign(userId, campaignId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('completeCampaign', () => {
    const userId = 'user-123';
    const brandId = 'brand-123';
    const campaignId = 'campaign-123';

    const mockBrand = {
      id: brandId,
      ownerId: userId,
      availableBalance: 0,
      lockedBalance: 500000,
    };

    const mockCampaign = {
      id: campaignId,
      brandId,
      status: CampaignStatus.ONGOING,
      rewardType: RewardType.FREE_PRODUCT_PLUS_FEE,
      feePerCreator: 50000,
      slots: 10,
      applications: [
        {
          id: 'app-1',
          tasks: [
            {
              id: 'task-1',
              status: 'LIVE_APPROVED',
            },
            {
              id: 'task-2',
              status: 'LIVE_APPROVED',
            },
          ],
        },
      ],
    };

    it('should complete campaign and unlock remaining funds', async () => {
      const totalLocked = mockCampaign.feePerCreator * mockCampaign.slots; // 500000
      const totalPaidOut = 2 * mockCampaign.feePerCreator; // 100000 (2 tasks approved)
      const remaining = totalLocked - totalPaidOut; // 400000

      mockPrismaService.brand.findUnique.mockResolvedValue(mockBrand);
      mockPrismaService.campaign.findUnique.mockResolvedValue(mockCampaign);
      mockPrismaService.campaign.update.mockResolvedValue({
        ...mockCampaign,
        status: CampaignStatus.COMPLETED,
      });
      mockWalletService.unlockRemainingFunds.mockResolvedValue({
        brand: {
          ...mockBrand,
          availableBalance: remaining,
          lockedBalance: mockBrand.lockedBalance - remaining,
        },
        transaction: { id: 'tx-123' },
      });

      const result = await service.completeCampaign(userId, campaignId);

      expect(result.status).toBe(CampaignStatus.COMPLETED);
      expect(mockWalletService.unlockRemainingFunds).toHaveBeenCalledWith(
        brandId,
        campaignId,
        remaining,
        userId,
      );
    });

    it('should complete campaign without unlocking if all funds were paid out', async () => {
      const allTasksApprovedCampaign = {
        ...mockCampaign,
        applications: [
          {
            id: 'app-1',
            tasks: Array(10).fill(null).map((_, i) => ({
              id: `task-${i}`,
              status: 'LIVE_APPROVED',
            })),
          },
        ],
      };

      mockPrismaService.brand.findUnique.mockResolvedValue(mockBrand);
      mockPrismaService.campaign.findUnique.mockResolvedValue(allTasksApprovedCampaign);
      mockPrismaService.campaign.update.mockResolvedValue({
        ...allTasksApprovedCampaign,
        status: CampaignStatus.COMPLETED,
      });

      const result = await service.completeCampaign(userId, campaignId);

      expect(result.status).toBe(CampaignStatus.COMPLETED);
      expect(mockWalletService.unlockRemainingFunds).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if brand not found', async () => {
      mockPrismaService.brand.findUnique.mockResolvedValue(null);

      await expect(service.completeCampaign(userId, campaignId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if campaign does not belong to brand', async () => {
      const otherBrandCampaign = {
        ...mockCampaign,
        brandId: 'other-brand-123',
      };

      mockPrismaService.brand.findUnique.mockResolvedValue(mockBrand);
      mockPrismaService.campaign.findUnique.mockResolvedValue(otherBrandCampaign);

      await expect(service.completeCampaign(userId, campaignId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });
});

