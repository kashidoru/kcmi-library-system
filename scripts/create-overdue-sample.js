const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const params = Object.fromEntries(
    args.map((a) => {
      const [k, v] = a.split('=');
      return [k.replace(/^--/, ''), v];
    })
  );

  try {
    const targetDays = params.days ? parseInt(params.days, 10) : 4;

    let user = null;
    if (params.userId) {
      user = await prisma.user.findUnique({ where: { id: params.userId } });
    } else {
      user = await prisma.user.findFirst({
        where: {
          AND: [
            { firstName: { contains: 'RRR', mode: 'insensitive' } },
            { lastName: { contains: 'Sumalpong', mode: 'insensitive' } },
          ],
        },
      });
    }

    if (!user) {
      console.error('User not found. Provide --userId or ensure RRR Sumalpong exists.');
      process.exit(1);
    }

    let copy = null;
    if (params.copyId) {
      copy = await prisma.bookcopy.findUnique({ where: { id: params.copyId }, include: { book: true } });
    } else {
      copy = await prisma.bookcopy.findFirst({ where: { status: 'AVAILABLE' }, include: { book: true } });
    }

    if (!copy) {
      console.error('No AVAILABLE book copy found. Provide --copyId to target a specific copy.');
      process.exit(1);
    }

    const now = new Date();
    const dueDate = new Date(now);
    dueDate.setDate(now.getDate() - targetDays);

    const borrow = await prisma.$transaction(async (tx) => {
      const fresh = await tx.bookcopy.findUnique({ where: { id: copy.id } });
      if (!fresh || fresh.status !== 'AVAILABLE') {
        throw new Error('Selected copy is not available');
      }

      const created = await tx.borrowtransaction.create({
        data: {
          id: `seed-bt-${Date.now()}`,
          userId: user.id,
          bookId: copy.bookId,
          bookCopyId: copy.id,
          borrowDate: new Date(now.getTime() - targetDays * 24 * 60 * 60 * 1000),
          dueDate,
          initialCondition: copy.condition || 'GOOD',
          status: 'ACTIVE',
        },
      });

      await tx.bookcopy.update({ where: { id: copy.id }, data: { status: 'BORROWED' } });
      await tx.book.update({ where: { id: copy.bookId }, data: { availableCopies: { decrement: 1 } } });

      return created;
    });

    console.log(`Created ${targetDays}-day overdue borrow for ${user.firstName} ${user.lastName}`);
    console.log(`Borrow ID: ${borrow.id} | Copy: ${copy.id} | Book: ${copy.book.title}`);
  } catch (err) {
    console.error('Failed to create overdue sample:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();


