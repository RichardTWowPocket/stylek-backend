import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { UserRole, CampaignStatus, RewardType } from '@prisma/client';

describe('Campaign E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let brandToken: string;
  let brandUserId: string;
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
    await prisma.campaignDeliverable.deleteMany();
    await prisma.campaign.deleteMany();
    await prisma.brand.deleteMany();
    await prisma.user.deleteMany();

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

    // Create brand profile with balance
    const brand = await prisma.brand.create({
      data: {
        ownerId: brandUserId,
        name: 'Test Brand',
        brandType: 'BRAND',
        availableBalance: 1000000,
        lockedBalance: 0,
      },
    });
    brandId = brand.id;

    brandToken = 'mock-brand-token';
  });

  afterAll(async () => {
    await prisma.campaignDeliverable.deleteMany();
    await prisma.campaign.deleteMany();
    await prisma.brand.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  describe('Brand Campaign Flow', () => {
    let campaignId: string;

    it('should create campaign', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/campaigns')
        .set('Authorization', `Bearer ${brandToken}`)
        .send({
          title: 'Test Campaign',
          goals: ['BRAND_AWARENESS'],
          campaignType: 'PRODUCT_SEEDING',
          promoType: 'PHYSICAL_PRODUCT',
          productName: 'Test Product',
          productImages: ['https://example.com/product.jpg'],
          productLink: 'https://example.com/product',
          normalPrice: 100000,
          rewardType: RewardType.FREE_PRODUCT_PLUS_FEE,
          feePerCreator: 50000,
          estimatedProductValue: 50000,
          slots: 10,
          eligibleRegions: ['Jakarta'],
          applyStartDate: new Date(Date.now() + 86400000).toISOString(),
          applyEndDate: new Date(Date.now() + 172800000).toISOString(),
          announcementDate: new Date(Date.now() + 259200000).toISOString(),
          postDeadline: new Date(Date.now() + 345600000).toISOString(),
          requirePreApproval: false,
          deliverables: [
            {
              deliverableType: 'INSTAGRAM_REELS',
              quantity: 1,
            },
          ],
        });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe(CampaignStatus.DRAFT);
      campaignId = response.body.id;
    });

    it('should publish campaign and lock funds', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/campaigns/${campaignId}/publish`)
        .set('Authorization', `Bearer ${brandToken}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe(CampaignStatus.OPEN);

      // Verify funds locked
      const brand = await prisma.brand.findUnique({ where: { id: brandId } });
      expect(brand).not.toBeNull();
      const totalToLock = 50000 * 10; // feePerCreator * slots
      expect(brand!.lockedBalance).toBe(totalToLock);
      expect(brand!.availableBalance).toBe(1000000 - totalToLock);

      // Verify transaction created
      const transaction = await prisma.brandWalletTransaction.findFirst({
        where: { brandId, type: 'LOCK_FUNDS', relatedCampaignId: campaignId },
      });
      expect(transaction).not.toBeNull();
      expect(transaction!.amount).toBe(totalToLock);
    });

    it('should complete campaign and unlock remaining funds', async () => {
      // Simulate some tasks were approved (paid out)
      // In real scenario, this would be done through task approval flow
      // For now, we'll manually update locked balance to simulate payouts
      await prisma.brand.update({
        where: { id: brandId },
        data: {
          lockedBalance: 400000, // 5 tasks paid out (5 * 50000 = 250000), remaining = 500000 - 250000 = 250000
        },
      });

      const response = await request(app.getHttpServer())
        .post(`/api/campaigns/${campaignId}/complete`)
        .set('Authorization', `Bearer ${brandToken}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe(CampaignStatus.COMPLETED);

      // Verify remaining funds unlocked
      const brand = await prisma.brand.findUnique({ where: { id: brandId } });
      expect(brand).not.toBeNull();
      expect(brand!.lockedBalance).toBe(0);
      expect(brand!.availableBalance).toBeGreaterThan(0);
    });
  });
});

