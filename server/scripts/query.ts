import { prisma } from '../../prismaClient';

async function main() {
  console.log('Connecting to database and fetching sample data...');

  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, createdAt: true },
    orderBy: { id: 'asc' },
  });

  console.log(`Found ${users.length} users:`);
  console.table(users);

  const recentEntries = await prisma.workoutEntry.findMany({
    orderBy: { createdAt: 'desc' },
    take: 20,
    select: { id: true, userId: true, day: true, exercise: true, amount: true, diff: true, note: true, createdAt: true },
  });

  console.log(`\nRecent workout entries (${recentEntries.length}):`);
  console.table(recentEntries);
}

main()
  .catch((e) => {
    console.error('Query script error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
