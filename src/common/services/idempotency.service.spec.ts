import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { IdempotencyService, IdempotencyStatus } from './idempotency.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('IdempotencyService', () => {
  let service: IdempotencyService;
  let prisma: PrismaService;

  const mockPrismaService = {
    idempotencyKey: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IdempotencyService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<IdempotencyService>(IdempotencyService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('checkIdempotencyKey', () => {
    it('should return exists: false if key does not exist', async () => {
      mockPrismaService.idempotencyKey.findUnique.mockResolvedValue(null);

      const result = await service.checkIdempotencyKey('non-existent-key');

      expect(result.exists).toBe(false);
      expect(result.status).toBeUndefined();
    });

    it('should return exists: true with status if key exists', async () => {
      mockPrismaService.idempotencyKey.findUnique.mockResolvedValue({
        key: 'test-key',
        status: IdempotencyStatus.COMPLETED,
        response: { result: 'test' },
      });

      const result = await service.checkIdempotencyKey('test-key');

      expect(result.exists).toBe(true);
      expect(result.status).toBe(IdempotencyStatus.COMPLETED);
      expect(result.response).toEqual({ result: 'test' });
    });
  });

  describe('createIdempotencyKey', () => {
    it('should create idempotency key with STARTED status', async () => {
      mockPrismaService.idempotencyKey.create.mockResolvedValue({
        id: 'idempotency-123',
        key: 'test-key',
        context: 'TOPUP_APPROVE',
        status: IdempotencyStatus.STARTED,
      });

      const result = await service.createIdempotencyKey('test-key', 'TOPUP_APPROVE');

      expect(result.id).toBe('idempotency-123');
      expect(mockPrismaService.idempotencyKey.create).toHaveBeenCalledWith({
        data: {
          key: 'test-key',
          context: 'TOPUP_APPROVE',
          status: IdempotencyStatus.STARTED,
        },
      });
    });

    it('should throw ConflictException if key already exists and is COMPLETED', async () => {
      mockPrismaService.idempotencyKey.create.mockRejectedValue(
        new Error('Unique constraint violation'),
      );
      mockPrismaService.idempotencyKey.findUnique.mockResolvedValue({
        key: 'test-key',
        status: IdempotencyStatus.COMPLETED,
      });

      await expect(
        service.createIdempotencyKey('test-key', 'TOPUP_APPROVE'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('completeIdempotencyKey', () => {
    it('should update key status to COMPLETED and store response', async () => {
      mockPrismaService.idempotencyKey.update.mockResolvedValue({
        id: 'idempotency-123',
        status: IdempotencyStatus.COMPLETED,
      });

      const response = { result: 'success' };
      await service.completeIdempotencyKey('test-key', response);

      expect(mockPrismaService.idempotencyKey.update).toHaveBeenCalledWith({
        where: { key: 'test-key' },
        data: {
          status: IdempotencyStatus.COMPLETED,
          response: response,
        },
      });
    });
  });

  describe('failIdempotencyKey', () => {
    it('should update key status to FAILED', async () => {
      mockPrismaService.idempotencyKey.update.mockResolvedValue({
        id: 'idempotency-123',
        status: IdempotencyStatus.FAILED,
      });

      await service.failIdempotencyKey('test-key');

      expect(mockPrismaService.idempotencyKey.update).toHaveBeenCalledWith({
        where: { key: 'test-key' },
        data: {
          status: IdempotencyStatus.FAILED,
          response: undefined,
        },
      });
    });

    it('should store error message if provided', async () => {
      const error = { message: 'Something went wrong' };
      await service.failIdempotencyKey('test-key', error);

      expect(mockPrismaService.idempotencyKey.update).toHaveBeenCalledWith({
        where: { key: 'test-key' },
        data: {
          status: IdempotencyStatus.FAILED,
          response: { error: 'Something went wrong' },
        },
      });
    });
  });
});

