import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { UserRole, WithdrawalStatus } from '@prisma/client';

describe('Withdrawal E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let creatorToken: string;
  let adminToken: string;
  let creatorUserId: string;
  let adminUserId: string;
  let creatorId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);

    // Clean database
    await prisma.creatorWalletTransaction.deleteMany();
    await prisma.withdrawalRequest.deleteMany();
    await prisma.creator.deleteMany();
    await prisma.user.deleteMany();

    // Create admin user
    const adminUser = await prisma.user.create({
      data: {
        email: 'admin@test.com',
        name: 'Admin User',
        passwordHash: 'hashed-password',
        role: UserRole.ADMIN,
      },
    });
    adminUserId = adminUser.id;

    // Create creator user
    const creatorUser = await prisma.user.create({
      data: {
        email: 'creator@test.com',
        name: 'Creator User',
        passwordHash: 'hashed-password',
        role: UserRole.CREATOR,
      },
    });
    creatorUserId = creatorUser.id;

    // Create creator profile with balance
    const creator = await prisma.creator.create({
      data: {
        userId: creatorUserId,
        displayName: 'Test Creator',
        creatorType: 'INDIVIDUAL',
        walletBalance: 500000,
        pendingEarnings: 0,
        lifetimeEarnings: 500000,
        bankAccountName: 'Test Creator',
        bankAccountNumber: '1234567890',
        bankName: 'BCA',
      },
    });
    creatorId = creator.id;

    creatorToken = 'mock-creator-token';
    adminToken = 'mock-admin-token';
  });

  afterAll(async () => {
    await prisma.creatorWalletTransaction.deleteMany();
    await prisma.withdrawalRequest.deleteMany();
    await prisma.creator.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  describe('Creator Withdrawal Flow', () => {
    it('should request withdrawal', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/wallet/creator/withdrawals')
        .set('Authorization', `Bearer ${creatorToken}`)
        .send({
          amount: 100000,
        });

      expect(response.status).toBe(201);
      expect(response.body.amount).toBe(100000);
      expect(response.body.status).toBe(WithdrawalStatus.PENDING);
    });

    it('should reject withdrawal if amount exceeds balance', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/wallet/creator/withdrawals')
        .set('Authorization', `Bearer ${creatorToken}`)
        .send({
          amount: 1000000, // More than balance
        });

      expect(response.status).toBe(400);
    });

    it('should list withdrawal requests for admin', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/admin/withdrawals?status=PENDING')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toBeInstanceOf(Array);
    });

    it('should approve withdrawal and deduct creator balance', async () => {
      // Create withdrawal request
      const withdrawalRequest = await prisma.withdrawalRequest.create({
        data: {
          creatorId,
          amount: 100000,
          status: WithdrawalStatus.PENDING,
          bankAccountName: 'Test Creator',
          bankAccountNumber: '1234567890',
          bankName: 'BCA',
        },
      });

      const creatorBefore = await prisma.creator.findUnique({ where: { id: creatorId } });
      expect(creatorBefore).not.toBeNull();
      const initialBalance = creatorBefore!.walletBalance;

      // Approve withdrawal
      const response = await request(app.getHttpServer())
        .post(`/api/admin/withdrawals/${withdrawalRequest.id}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          externalRef: 'TRF123456789',
        });

      expect(response.status).toBe(200);
      expect(response.body.withdrawal.status).toBe(WithdrawalStatus.APPROVED);

      // Verify creator balance deducted
      const creator = await prisma.creator.findUnique({ where: { id: creatorId } });
      expect(creator).not.toBeNull();
      expect(creator!.walletBalance).toBe(initialBalance - 100000);

      // Verify transaction created
      const transaction = await prisma.creatorWalletTransaction.findFirst({
        where: { creatorId, type: 'WITHDRAWAL' },
      });
      expect(transaction).not.toBeNull();
      expect(transaction!.amount).toBe(-100000);
    });

    it('should reject withdrawal without deducting balance', async () => {
      // Create withdrawal request
      const withdrawalRequest = await prisma.withdrawalRequest.create({
        data: {
          creatorId,
          amount: 50000,
          status: WithdrawalStatus.PENDING,
          bankAccountName: 'Test Creator',
          bankAccountNumber: '1234567890',
          bankName: 'BCA',
        },
      });

      const creatorBefore = await prisma.creator.findUnique({ where: { id: creatorId } });
      expect(creatorBefore).not.toBeNull();
      const initialBalance = creatorBefore!.walletBalance;

      // Reject withdrawal
      const response = await request(app.getHttpServer())
        .post(`/api/admin/withdrawals/${withdrawalRequest.id}/reject`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          reason: 'Bank account details do not match',
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe(WithdrawalStatus.REJECTED);

      // Verify creator balance unchanged
      const creator = await prisma.creator.findUnique({ where: { id: creatorId } });
      expect(creator).not.toBeNull();
      expect(creator!.walletBalance).toBe(initialBalance);
    });
  });
});

