// ════════════════════════════════════════════════════════════
//  Favorite Service — manage favorite salons
// ════════════════════════════════════════════════════════════

import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FavoriteService {
  private readonly logger = new Logger(FavoriteService.name);

  constructor(private prisma: PrismaService) {}

  /** Get customer's favorite salons */
  async getFavorites(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    const favorites = await this.prisma.favoriteSalon.findMany({
      where: { customerId: customer.id },
      orderBy: { createdAt: 'desc' },
      include: {
        salon: {
          include: {
            reviews: { select: { rating: true } },
            services: { select: { price: true }, take: 1, orderBy: { price: 'asc' } },
          },
        },
      },
    });

    return favorites.map(f => ({
      id: f.salon.id,
      favoriteId: f.id,
      name: f.salon.name,
      address: f.salon.address,
      city: f.salon.city,
      coverImageUrl: f.salon.coverImageUrl,
      rating: f.salon.reviews.length > 0
        ? f.salon.reviews.reduce((sum, r) => sum + r.rating, 0) / f.salon.reviews.length
        : 0,
      reviewCount: f.salon.reviews.length,
      startsFrom: f.salon.services[0]?.price ?? 0,
    }));
  }

  /** Get just the list of favorite salon IDs for the current user */
  async getFavoriteSalonIds(userId: string): Promise<string[]> {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) return [];

    const favs = await this.prisma.favoriteSalon.findMany({
      where: { customerId: customer.id },
      select: { salonId: true },
    });
    return favs.map(f => f.salonId);
  }

  /** Add a salon to favorites */
  async addFavorite(userId: string, salonId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    const salon = await this.prisma.salon.findUnique({
      where: { id: salonId },
    });
    if (!salon) throw new NotFoundException('Salon not found');

    try {
      await this.prisma.favoriteSalon.create({
        data: { customerId: customer.id, salonId },
      });
      return { added: true, salonId };
    } catch {
      throw new ConflictException('Already in favorites');
    }
  }

  /** Remove a salon from favorites */
  async removeFavorite(userId: string, salonId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    const fav = await this.prisma.favoriteSalon.findUnique({
      where: { customerId_salonId: { customerId: customer.id, salonId } },
    });
    if (!fav) throw new NotFoundException('Favorite not found');

    await this.prisma.favoriteSalon.delete({ where: { id: fav.id } });
    return { deleted: true, salonId };
  }
}
