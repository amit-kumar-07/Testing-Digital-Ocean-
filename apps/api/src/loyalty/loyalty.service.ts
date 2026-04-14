// ════════════════════════════════════════════════════════════
//  Loyalty Service
// ════════════════════════════════════════════════════════════

import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const TIER_ORDER = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'] as const;

const TIER_THRESHOLDS: Record<string, number> = {
  BRONZE: 0,
  SILVER: 500,
  GOLD: 1500,
  PLATINUM: 5000,
};

function getTierFromPoints(points: number): string {
  if (points >= TIER_THRESHOLDS.PLATINUM) return 'PLATINUM';
  if (points >= TIER_THRESHOLDS.GOLD) return 'GOLD';
  if (points >= TIER_THRESHOLDS.SILVER) return 'SILVER';
  return 'BRONZE';
}

function getNextTier(current: string) {
  const idx = TIER_ORDER.indexOf(current as any);
  if (idx >= 0 && idx < TIER_ORDER.length - 1) return TIER_ORDER[idx + 1];
  return null;
}

/** Which tiers is the customer eligible for? (up to & including their tier) */
function eligibleTiers(tier: string): string[] {
  const idx = TIER_ORDER.indexOf(tier as any);
  return TIER_ORDER.slice(0, idx + 1) as unknown as string[];
}

@Injectable()
export class LoyaltyService {
  private readonly logger = new Logger(LoyaltyService.name);

  constructor(private prisma: PrismaService) {}

  // ─── Seed default rewards if table is empty ──────────────
  async onModuleInit() {
    const count = await this.prisma.loyaltyReward.count();
    if (count > 0) return;
    this.logger.log('Seeding default loyalty rewards...');
    await this.prisma.loyaltyReward.createMany({
      data: [
        {
          title: '₹100 Off Haircut',
          category: 'Haircut',
          categoryColor: '#3CBCB0',
          image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAYxId956IBWaQiTvV1waLXb1gEZ0-58VyEaJdQcQP0dA9Uc19McLLHUIVt7shMJNclhP6gognd6FAmNQK5d4L2xRYw6MY-FYUf1p402ASAI-i4fHhPjjs6WUeswx10OrFQNzWoC_p4Pdmz8HEWqJNSxFnt8HCqfb9NPCTmtEyMbLLhltuoFHMGcbs08hAOcSL7zcNGjEbkeOB_3eqClNK-IJwg4SPhubfWxErj30jVx2mH3QJX4CiutVkNjlrWmJbzbZ_ikuMafQ',
          description: 'Get ₹100 off on any haircut service',
          minTier: 'BRONZE' as any,
          pointsCost: 0,
          validUntil: new Date('2026-11-30'),
        },
        {
          title: 'Free Beard Trim',
          category: 'Grooming',
          categoryColor: '#8B5CF6',
          image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCJboeesH7k-GRf0SnaFYdCTthqbhZ3T-CJ1eNfQH_HND22ZP0MFwt2JVCsaHXuW9kBpMVPiWTtTTBkvQ0zw7X6D3v1bHfYHlG5jixNa_CHDDBIGMCZRcIumVjeDdNXnLn356AfY0UKDj33JFm71DFtbuOQYMNmn-SCjw2dYEHZWkywH4a5JW7vz4z05YcYGuXW9Sz3l2zw1qCHBg9Q8HbBv0nUhYH-7Lzere_gITLuU6vxS8ugju5uEPhQlRGZ9SFjnKH1cyj2jA',
          description: 'Free beard trim on your next visit',
          minTier: 'BRONZE' as any,
          pointsCost: 0,
          validUntil: new Date('2026-12-15'),
        },
        {
          title: '₹200 Off Any Service',
          category: 'Premium',
          categoryColor: '#F59E0B',
          image: null,
          description: 'Silver-tier exclusive: ₹200 off',
          minTier: 'SILVER' as any,
          pointsCost: 200,
          validUntil: new Date('2026-12-31'),
        },
        {
          title: 'Free Haircut',
          category: 'Haircut',
          categoryColor: '#3CBCB0',
          image: null,
          description: 'Gold members get a free haircut',
          minTier: 'GOLD' as any,
          pointsCost: 500,
          validUntil: new Date('2027-03-31'),
        },
      ],
    });
  }

  // ─── Customer loyalty summary ────────────────────────────
  async getLoyaltySummary(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    const accounts = await this.prisma.loyaltyAccount.findMany({
      where: { customerId: customer.id },
      include: { salon: { select: { name: true, id: true } } },
    });

    const totalPoints = accounts.reduce((s, a) => s + a.points, 0);
    const totalVisits = accounts.reduce((s, a) => s + a.visits, 0);
    const tier = getTierFromPoints(totalPoints);
    const nextTier = getNextTier(tier);
    const nextTierThreshold = nextTier
      ? TIER_THRESHOLDS[nextTier]
      : totalPoints;
    const currentTierThreshold = TIER_THRESHOLDS[tier];
    const pointsToNext = nextTier ? nextTierThreshold - totalPoints : 0;
    const progressPercent = nextTier
      ? Math.round(
          ((totalPoints - currentTierThreshold) /
            (nextTierThreshold - currentTierThreshold)) *
            100,
        )
      : 100;

    // ── Fetch tier-appropriate rewards ──
    const tiers = eligibleTiers(tier) as any[];
    const allRewards = await this.prisma.loyaltyReward.findMany({
      where: { active: true },
      orderBy: { createdAt: 'asc' },
    });

    const now = new Date();
    const rewards = allRewards.map((r) => {
      const unlocked = tiers.includes(r.minTier);
      const expired = r.validUntil ? r.validUntil < now : false;
      return {
        id: r.id,
        title: r.title,
        category: r.category,
        categoryColor: r.categoryColor,
        image: r.image,
        description: r.description,
        pointsCost: r.pointsCost,
        validUntil: r.validUntil
          ? r.validUntil.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
          : null,
        locked: !unlocked || expired,
        minTier: r.minTier,
      };
    });

    return {
      totalPoints,
      totalVisits,
      tier: tier.charAt(0) + tier.slice(1).toLowerCase(), // "Bronze"
      nextTier: nextTier
        ? nextTier.charAt(0) + nextTier.slice(1).toLowerCase()
        : null,
      pointsToNext,
      progressPercent,
      rewards,
      accounts: accounts.map((a) => ({
        salonId: a.salonId,
        salonName: a.salon.name,
        points: a.points,
        visits: a.visits,
      })),
    };
  }

  // ─── Award points ────────────────────────────────────────
  async awardPoints(customerId: string, salonId: string, points: number) {
    this.logger.log(`Awarding ${points} points to customer ${customerId} at salon ${salonId}`);

    const account = await this.prisma.loyaltyAccount.upsert({
      where: { customerId_salonId: { customerId, salonId } },
      create: {
        customerId,
        salonId,
        points,
        visits: 1,
        tier: getTierFromPoints(points) as any,
      },
      update: {
        points: { increment: points },
        visits: { increment: 1 },
      },
    });

    const newTier = getTierFromPoints(account.points);
    if (newTier !== account.tier) {
      await this.prisma.loyaltyAccount.update({
        where: { id: account.id },
        data: { tier: newTier as any },
      });
    }

    return account;
  }

  // ─── Admin: list all rewards ─────────────────────────────
  async listRewards() {
    return this.prisma.loyaltyReward.findMany({
      orderBy: { createdAt: 'asc' },
    });
  }

  // ─── Admin: create reward ────────────────────────────────
  async createReward(data: {
    title: string;
    category: string;
    categoryColor?: string;
    image?: string;
    description?: string;
    minTier?: string;
    pointsCost?: number;
    validUntil?: string;
  }) {
    return this.prisma.loyaltyReward.create({
      data: {
        title: data.title,
        category: data.category,
        categoryColor: data.categoryColor || '#3CBCB0',
        image: data.image || null,
        description: data.description || null,
        minTier: (data.minTier as any) || 'BRONZE',
        pointsCost: data.pointsCost ?? 0,
        validUntil: data.validUntil ? new Date(data.validUntil) : null,
      },
    });
  }

  // ─── Admin: update reward ────────────────────────────────
  async updateReward(
    id: string,
    data: Partial<{
      title: string;
      category: string;
      categoryColor: string;
      image: string;
      description: string;
      minTier: string;
      pointsCost: number;
      validUntil: string;
      active: boolean;
    }>,
  ) {
    const existing = await this.prisma.loyaltyReward.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Reward not found');
    return this.prisma.loyaltyReward.update({
      where: { id },
      data: {
        ...data,
        minTier: data.minTier ? (data.minTier as any) : undefined,
        validUntil: data.validUntil ? new Date(data.validUntil) : undefined,
      },
    });
  }

  // ─── Admin: delete reward ────────────────────────────────
  async deleteReward(id: string) {
    const existing = await this.prisma.loyaltyReward.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Reward not found');
    await this.prisma.loyaltyReward.delete({ where: { id } });
    return { deleted: true };
  }
}
