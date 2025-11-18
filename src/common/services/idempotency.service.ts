import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export enum IdempotencyStatus {
  STARTED = 'STARTED',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

@Injectable()
export class IdempotencyService {
  constructor(private prisma: PrismaService) {}

  /**
   * Check if an idempotency key exists and return its status
   */
  async checkIdempotencyKey(key: string): Promise<{
    exists: boolean;
    status?: IdempotencyStatus;
    response?: any;
  }> {
    const idempotencyKey = await this.prisma.idempotencyKey.findUnique({
      where: { key },
    });

    if (!idempotencyKey) {
      return { exists: false };
    }

    return {
      exists: true,
      status: idempotencyKey.status as IdempotencyStatus,
      response: idempotencyKey.response,
    };
  }

  /**
   * Create a new idempotency key with STARTED status
   */
  async createIdempotencyKey(
    key: string,
    context: string,
  ): Promise<{ id: string }> {
    try {
      const idempotencyKey = await this.prisma.idempotencyKey.create({
        data: {
          key,
          context,
          status: IdempotencyStatus.STARTED,
        },
      });

      return { id: idempotencyKey.id };
    } catch (error) {
      // If key already exists (race condition), check its status
      const existing = await this.checkIdempotencyKey(key);
      if (existing.exists && existing.status === IdempotencyStatus.COMPLETED) {
        throw new ConflictException(
          'This operation has already been completed',
        );
      }
      throw error;
    }
  }

  /**
   * Mark idempotency key as COMPLETED and store response
   */
  async completeIdempotencyKey(key: string, response: any): Promise<void> {
    await this.prisma.idempotencyKey.update({
      where: { key },
      data: {
        status: IdempotencyStatus.COMPLETED,
        response: response as any,
      },
    });
  }

  /**
   * Mark idempotency key as FAILED
   */
  async failIdempotencyKey(key: string, error?: any): Promise<void> {
    await this.prisma.idempotencyKey.update({
      where: { key },
      data: {
        status: IdempotencyStatus.FAILED,
        response: error ? { error: error.message } : undefined,
      },
    });
  }

  /**
   * Get or create idempotency key ID for linking to transactions
   */
  async getIdempotencyKeyId(key: string): Promise<string | null> {
    const idempotencyKey = await this.prisma.idempotencyKey.findUnique({
      where: { key },
      select: { id: true },
    });

    return idempotencyKey?.id || null;
  }
}

