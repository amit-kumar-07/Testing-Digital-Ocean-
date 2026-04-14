// ════════════════════════════════════════════════════════════
//  Profile Module — Customer & Barber profile CRUD
// ════════════════════════════════════════════════════════════

import { Module } from '@nestjs/common';
import { CustomerProfileController, BarberProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { PrismaModule } from '../prisma/prisma.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [PrismaModule, RedisModule],
  controllers: [CustomerProfileController, BarberProfileController],
  providers: [ProfileService],
  exports: [ProfileService],
})
export class ProfileModule {}
