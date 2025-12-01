import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CampaignsService } from './campaigns.service';
import { CampaignsController } from './campaigns.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { TasksModule } from '../tasks/tasks.module';
import { WalletModule } from '../wallet/wallet.module';
import { CommonModule } from '../common/common.module';
import { NotificationsModule } from '../notifications/notifications.module';
import cacheConfig from '../config/cache.config';

@Module({
  imports: [
    CacheModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const cacheConfigValue = configService.get('cache');
        // Use in-memory cache with configurable TTL
        // Redis can be added later via cache-manager-redis-store if needed
        return {
          ttl: (cacheConfigValue?.ttl || 45) * 1000, // Convert to milliseconds
          max: 100, // Maximum number of items in cache
        };
      },
    }),
    ConfigModule.forFeature(cacheConfig),
    PrismaModule,
    TasksModule,
    WalletModule,
    CommonModule,
    NotificationsModule,
  ],
  controllers: [CampaignsController],
  providers: [CampaignsService],
  exports: [CampaignsService],
})
export class CampaignsModule {}

