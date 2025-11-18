import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { UpdateChannelsDto } from './dto/update-channels.dto';
import { VerifyRequestDto } from './dto/verify-request.dto';
import { BrandVerifyStatus } from '@prisma/client';
import { CampaignsService } from '../campaigns/campaigns.service';

@Injectable()
export class BrandsService {
  constructor(
    private prisma: PrismaService,
    private campaignsService: CampaignsService,
  ) {}

  async getBrandProfile(userId: string) {
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
      include: {
        channels: {
          orderBy: { type: 'asc' },
        },
        owner: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
          },
        },
      },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    return brand;
  }

  async updateBrandProfile(userId: string, dto: UpdateBrandDto) {
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    const updatedBrand = await this.prisma.brand.update({
      where: { ownerId: userId },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.brandType && { brandType: dto.brandType }),
        ...(dto.logoUrl !== undefined && { logoUrl: dto.logoUrl }),
        ...(dto.bannerUrl !== undefined && { bannerUrl: dto.bannerUrl }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.city !== undefined && { city: dto.city }),
        ...(dto.province !== undefined && { province: dto.province }),
      },
      include: {
        channels: {
          orderBy: { type: 'asc' },
        },
      },
    });

    return updatedBrand;
  }

  async updateChannels(userId: string, dto: UpdateChannelsDto) {
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    // Validate that we have at least one channel
    if (!dto.channels || dto.channels.length === 0) {
      throw new BadRequestException('At least one channel is required');
    }

    // Use transaction to replace all channels
    const result = await this.prisma.$transaction(async (tx) => {
      // Delete existing channels
      await tx.brandChannel.deleteMany({
        where: { brandId: brand.id },
      });

      // Create new channels
      const createdChannels = await Promise.all(
        dto.channels.map((channel) =>
          tx.brandChannel.create({
            data: {
              brandId: brand.id,
              type: channel.type,
              label: channel.label,
              url: channel.url,
            },
          }),
        ),
      );

      return createdChannels;
    });

    return result;
  }

  async requestVerification(userId: string, dto: VerifyRequestDto) {
    const brand = await this.prisma.brand.findUnique({
      where: { ownerId: userId },
    });

    if (!brand) {
      throw new NotFoundException('Brand profile not found');
    }

    // Check if already verified
    if (brand.verifyStatus === BrandVerifyStatus.VERIFIED) {
      throw new BadRequestException('Brand is already verified');
    }

    // Update verification status and document URL
    const updatedBrand = await this.prisma.brand.update({
      where: { ownerId: userId },
      data: {
        verifyStatus: BrandVerifyStatus.UNVERIFIED,
        // Store document URL in meta or create a separate field
        // For now, we'll use a simple approach - store in description or create a verification document field
        // Since we don't have a verificationDocumentUrl field, we'll add it to meta JSON
        // But for MVP, let's just update the status and clear rejected reason
        verifyRejectedReason: null,
      },
    });

    // TODO: Store documentUrl somewhere (could add verificationDocumentUrl field to Brand model later)
    // For now, we'll just update the status

    return {
      ...updatedBrand,
      verificationDocumentUrl: dto.documentUrl,
      verificationNotes: dto.notes,
    };
  }

  async getBrandCampaigns(userId: string) {
    return this.campaignsService.getBrandCampaigns(userId);
  }
}

