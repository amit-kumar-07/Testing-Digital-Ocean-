import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { FavoriteService } from './favorite.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@quick-cuts/shared';

@ApiTags('Favorites')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('favorites')
export class FavoriteController {
  constructor(private favoriteService: FavoriteService) {}

  @Get()
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get my favorite salons' })
  getFavorites(@CurrentUser('id') userId: string) {
    return this.favoriteService.getFavorites(userId);
  }

  @Get('ids')
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: 'Get my favorite salon IDs' })
  getFavoriteSalonIds(@CurrentUser('id') userId: string) {
    return this.favoriteService.getFavoriteSalonIds(userId);
  }

  @Post(':salonId')
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add salon to favorites' })
  addFavorite(
    @CurrentUser('id') userId: string,
    @Param('salonId') salonId: string,
  ) {
    return this.favoriteService.addFavorite(userId, salonId);
  }

  @Delete(':salonId')
  @Roles(UserRole.CUSTOMER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove salon from favorites' })
  removeFavorite(
    @CurrentUser('id') userId: string,
    @Param('salonId') salonId: string,
  ) {
    return this.favoriteService.removeFavorite(userId, salonId);
  }
}
