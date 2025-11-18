import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { UserRole } from '@prisma/client';

describe('Wallet E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let brandToken: string;
  let adminToken: string;
  let brandUserId: string;
  let adminUserId: string;
  let brandId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);

    // Clean database
    await prisma.brandWalletTransaction.deleteMany();
    await prisma.brandTopUpRequest.deleteMany();
    await prisma.brand.deleteMany();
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

    // Create brand user
    const brandUser = await prisma.user.create({
      data: {
        email: 'brand@test.com',
        name: 'Brand User',
        passwordHash: 'hashed-password',
        role: UserRole.BRAND,
      },
    });
    brandUserId = brandUser.id;

    // Create brand profile
    const brand = await prisma.brand.create({
      data: {
        ownerId: brandUserId,
        name: 'Test Brand',
        brandType: 'BRAND',
        availableBalance: 0,
        lockedBalance: 0,
      },
    });
    brandId = brand.id;

    // Login as brand (simplified - in real scenario use auth endpoint)
    brandToken = 'mock-brand-token';
    adminToken = 'mock-admin-token';
  });

  afterAll(async () => {
    await prisma.brandWalletTransaction.deleteMany();
    await prisma.brandTopUpRequest.deleteMany();
    await prisma.brand.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  describe('Brand Top-up Flow', () => {
    it('should create top-up request', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/wallet/brand/topups')
        .set('Authorization', `Bearer ${brandToken}`)
        .send({
          amount: 1000000,
          proofImageUrl: 'https://example.com/proof.jpg',
        });

      expect(response.status).toBe(201);
      expect(response.body.amount).toBe(1000000);
      expect(response.body.status).toBe('PENDING');
    });

    it('should list top-up requests for admin', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/admin/topups?status=PENDING')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data).toBeInstanceOf(Array);
    });

    it('should approve top-up and update brand balance', async () => {
      // Create top-up request
      const topUpRequest = await prisma.brandTopUpRequest.create({
        data: {
          brandId,
          amount: 500000,
          status: 'PENDING',
        },
      });

      // Approve top-up
      const response = await request(app.getHttpServer())
        .post(`/api/admin/topups/${topUpRequest.id}/approve`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.topUp.status).toBe('APPROVED');

      // Verify brand balance updated
      const brand = await prisma.brand.findUnique({ where: { id: brandId } });
      expect(brand).not.toBeNull();
      expect(brand!.availableBalance).toBe(500000);

      // Verify transaction created
      const transaction = await prisma.brandWalletTransaction.findFirst({
        where: { brandId, type: 'TOP_UP' },
      });
      expect(transaction).not.toBeNull();
      expect(transaction!.amount).toBe(500000);
    });
  });
});

