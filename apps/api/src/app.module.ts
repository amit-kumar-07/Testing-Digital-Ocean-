import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { AuthModule } from './auth/auth.module';
import { QueueModule } from './queue/queue.module';
import { ProfileModule } from './profile/profile.module';
import { SalonModule } from './salon/salon.module';
import { LeaveModule } from './leave/leave.module';
import { BookingModule } from './booking/booking.module';
import { ReviewModule } from './review/review.module';
import { FavoriteModule } from './favorite/favorite.module';
import { NotificationModule } from './notification/notification.module';
import { LoyaltyModule } from './loyalty/loyalty.module';
import { UploadModule } from './upload/upload.module';
import { SchedulerModule } from './scheduler/scheduler.module';

@Module({
  imports: [
    // Global config
    ConfigModule.forRoot({ isGlobal: true }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,  // 60 seconds
        limit: 10,    // 10 requests per window (overridden per-route)
      },
    ]),

    // Core infra
    PrismaModule,
    RedisModule,

    // Feature modules
    AuthModule,
    QueueModule,
    ProfileModule,
    SalonModule,
    LeaveModule,
    BookingModule,
    ReviewModule,
    FavoriteModule,
    NotificationModule,
    LoyaltyModule,
    UploadModule,
    SchedulerModule,
  ],
})
export class AppModule {}
