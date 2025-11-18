import { Module } from '@nestjs/common';
import { IdempotencyService } from './services/idempotency.service';
import { AuthorizationService } from './services/authorization.service';
import { FinancialLoggerService } from './services/financial-logger.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [IdempotencyService, AuthorizationService, FinancialLoggerService],
  exports: [IdempotencyService, AuthorizationService, FinancialLoggerService],
})
export class CommonModule {}

