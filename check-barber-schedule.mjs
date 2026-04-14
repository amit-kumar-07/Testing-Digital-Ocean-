import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { PrismaClient } = require('./node_modules/@prisma/client');
const p = new PrismaClient();

const barbers = await p.barberProfile.findMany({
  where: { salonId: 'c7d11e26-f456-43ce-b0b3-9fcfeafae3c7' },
  select: { id: true, firstName: true, workingDays: true, startTime: true, endTime: true }
});
console.log('BARBER SCHEDULES:', JSON.stringify(barbers, null, 2));

await p.$disconnect();
