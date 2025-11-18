import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { AuthorizationService } from './authorization.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('AuthorizationService', () => {
  let service: AuthorizationService;
  let prisma: PrismaService;

  const mockPrismaService = {
    campaign: {
      findUnique: jest.fn(),
    },
    creatorTask: {
      findUnique: jest.fn(),
    },
    brand: {
      findUnique: jest.fn(),
    },
    creator: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthorizationService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<AuthorizationService>(AuthorizationService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('ensureBrandOwnsCampaign', () => {
    it('should pass if brand owns campaign', async () => {
      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: 'campaign-123',
        brandId: 'brand-123',
      });

      await expect(
        service.ensureBrandOwnsCampaign('brand-123', 'campaign-123'),
      ).resolves.not.toThrow();
    });

    it('should throw NotFoundException if campaign does not exist', async () => {
      mockPrismaService.campaign.findUnique.mockResolvedValue(null);

      await expect(
        service.ensureBrandOwnsCampaign('brand-123', 'campaign-123'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if brand does not own campaign', async () => {
      mockPrismaService.campaign.findUnique.mockResolvedValue({
        id: 'campaign-123',
        brandId: 'other-brand-456',
      });

      await expect(
        service.ensureBrandOwnsCampaign('brand-123', 'campaign-123'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('ensureCreatorOwnsTask', () => {
    it('should pass if creator owns task', async () => {
      mockPrismaService.creatorTask.findUnique.mockResolvedValue({
        id: 'task-123',
        application: {
          creatorId: 'creator-123',
        },
      });

      await expect(
        service.ensureCreatorOwnsTask('creator-123', 'task-123'),
      ).resolves.not.toThrow();
    });

    it('should throw NotFoundException if task does not exist', async () => {
      mockPrismaService.creatorTask.findUnique.mockResolvedValue(null);

      await expect(
        service.ensureCreatorOwnsTask('creator-123', 'task-123'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if creator does not own task', async () => {
      mockPrismaService.creatorTask.findUnique.mockResolvedValue({
        id: 'task-123',
        application: {
          creatorId: 'other-creator-456',
        },
      });

      await expect(
        service.ensureCreatorOwnsTask('creator-123', 'task-123'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getBrandIdForUser', () => {
    it('should return brand ID for user', async () => {
      mockPrismaService.brand.findUnique.mockResolvedValue({
        id: 'brand-123',
      });

      const result = await service.getBrandIdForUser('user-123');

      expect(result).toBe('brand-123');
    });

    it('should throw NotFoundException if brand profile does not exist', async () => {
      mockPrismaService.brand.findUnique.mockResolvedValue(null);

      await expect(service.getBrandIdForUser('user-123')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getCreatorIdForUser', () => {
    it('should return creator ID for user', async () => {
      mockPrismaService.creator.findUnique.mockResolvedValue({
        id: 'creator-123',
      });

      const result = await service.getCreatorIdForUser('user-123');

      expect(result).toBe('creator-123');
    });

    it('should throw NotFoundException if creator profile does not exist', async () => {
      mockPrismaService.creator.findUnique.mockResolvedValue(null);

      await expect(service.getCreatorIdForUser('user-123')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});

