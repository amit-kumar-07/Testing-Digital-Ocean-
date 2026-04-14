import { Module, forwardRef } from '@nestjs/common';
import { SalonOwnerController, SalonsPublicController } from './salon.controller';
import { SalonService } from './salon.service';
import { PrismaModule } from '../prisma/prisma.module';
import { BookingModule } from '../booking/booking.module';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [PrismaModule, BookingModule, forwardRef(() => NotificationModule)],
  controllers: [SalonOwnerController, SalonsPublicController],
  providers: [SalonService],
  exports: [SalonService],
})
export class SalonModule {}
