import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { IdempotencyService, IdempotencyStatus } from '../services/idempotency.service';
import { IDEMPOTENT_KEY } from '../decorators/idempotent.decorator';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(
    private reflector: Reflector,
    private idempotencyService: IdempotencyService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const isIdempotent = this.reflector.getAllAndOverride<boolean>(
      IDEMPOTENT_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!isIdempotent) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const idempotencyKey =
      request.headers['idempotency-key'] || request.body?.idempotencyKey;

    if (!idempotencyKey) {
      throw new BadRequestException(
        'Idempotency-Key header or idempotencyKey field is required',
      );
    }

    // Check if key already exists
    const check = await this.idempotencyService.checkIdempotencyKey(
      idempotencyKey,
    );

    if (check.exists) {
      if (check.status === IdempotencyStatus.COMPLETED) {
        // Return previous response
        throw new ConflictException({
          message: 'This operation has already been completed',
          previousResponse: check.response,
        });
      } else if (check.status === IdempotencyStatus.STARTED) {
        // Operation in progress, reject duplicate
        throw new ConflictException(
          'An operation with this idempotency key is already in progress',
        );
      }
    }

    // Create idempotency key
    const contextName = this.getContextName(request);
    await this.idempotencyService.createIdempotencyKey(
      idempotencyKey,
      contextName,
    );

    // Execute handler and capture response
    return new Observable((observer) => {
      next.handle().subscribe({
        next: async (value) => {
          // Mark as completed with response
          await this.idempotencyService.completeIdempotencyKey(
            idempotencyKey,
            value,
          );
          observer.next(value);
          observer.complete();
        },
        error: async (error) => {
          // Mark as failed
          await this.idempotencyService.failIdempotencyKey(idempotencyKey, error);
          observer.error(error);
        },
      });
    });
  }

  private getContextName(request: any): string {
    const path = request.route?.path || request.url;
    const method = request.method;

    // Extract context from path
    if (path.includes('topups') && method === 'POST') {
      return 'TOPUP_APPROVE';
    }
    if (path.includes('withdrawals') && method === 'POST') {
      return 'WITHDRAWAL_APPROVE';
    }
    if (path.includes('publish') && method === 'POST') {
      return 'CAMPAIGN_PUBLISH';
    }
    if (path.includes('review-live') && method === 'POST') {
      return 'PAYOUT_REWARD';
    }

    return `${method}_${path}`;
  }
}

