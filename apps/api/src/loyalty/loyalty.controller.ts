import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { LoyaltyService } from './loyalty.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@quick-cuts/shared';

@ApiTags('Loyalty')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('loyalty')
export class LoyaltyController {
  constructor(private loyaltyService: LoyaltyService) {}

  @Get()
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get my loyalty summary + rewards' })
  getSummary(@CurrentUser('id') userId: string) {
    return this.loyaltyService.getLoyaltySummary(userId);
  }

  // ─── Reward management (barber / admin) ──────────────────
  @Get('rewards')
  @Roles(UserRole.BARBER)
  @ApiOperation({ summary: 'List all loyalty rewards' })
  listRewards() {
    return this.loyaltyService.listRewards();
  }

  @Post('rewards')
  @Roles(UserRole.BARBER)
  @ApiOperation({ summary: 'Create a loyalty reward' })
  createReward(@Body() body: any) {
    return this.loyaltyService.createReward(body);
  }

  @Put('rewards/:id')
  @Roles(UserRole.BARBER)
  @ApiOperation({ summary: 'Update a loyalty reward' })
  updateReward(@Param('id') id: string, @Body() body: any) {
    return this.loyaltyService.updateReward(id, body);
  }

  @Delete('rewards/:id')
  @Roles(UserRole.BARBER)
  @ApiOperation({ summary: 'Delete a loyalty reward' })
  deleteReward(@Param('id') id: string) {
    return this.loyaltyService.deleteReward(id);
  }
}
