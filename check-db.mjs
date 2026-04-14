import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { PrismaClient } = require('./node_modules/@prisma/client');
const p = new PrismaClient();

const SALON_ID = 'c7d11e26-f456-43ce-b0b3-9fcfeafae3c7';

const barbers = await p.barberProfile.findMany({
  where: { salonId: SALON_ID },
  select: { id: true, firstName: true, lastName: true, isAvailable: true, userId: true }
});
console.log('BARBERS:', JSON.stringify(barbers, null, 2));

const reviews = await p.review.findMany({
  where: { salonId: SALON_ID },
  select: { id: true, barberId: true, rating: true, comment: true, customerId: true, bookingId: true }
});
console.log('REVIEWS:', JSON.stringify(reviews, null, 2));

const queueEntries = await p.queueEntry.findMany({
  where: { salonId: SALON_ID },
  orderBy: { createdAt: 'desc' },
  take: 3,
  select: { id: true, barberId: true, customerId: true, status: true, bookingId: true, serviceName: true, createdAt: true }
});
console.log('RECENT QUEUE:', JSON.stringify(queueEntries, null, 2));

await p.$disconnect();
