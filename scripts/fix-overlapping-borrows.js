/**
 * Script to fix overlapping borrows for users who exceed their maximum borrowing limit
 * This script will:
 * 1. Find users with borrows exceeding their limit
 * 2. Identify excess transactions
 * 3. Either move them to other users or mark as returned if invalid
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixOverlappingBorrows() {
  try {
    console.log('🔍 Starting fix for overlapping borrows...\n');

    // Get all users with their current borrow counts
    const users = await prisma.user.findMany({
      where: {
        role: { in: ['STUDENT', 'TEACHER'] },
        status: 'ACTIVE'
      },
      include: {
        _count: {
          select: {
            borrowtransaction: {
              where: {
                returnDate: null // Only count unreturned books
              }
            }
          }
        }
      }
    });

    console.log(`📊 Found ${users.length} active users\n`);

    // Find users exceeding their limit
    const usersExceedingLimit = [];
    
    for (const user of users) {
      const currentBorrows = user._count.borrowtransaction;
      const maxBorrows = user.role === 'STUDENT' ? 3 : user.role === 'TEACHER' ? 10 : 20;
      
      if (currentBorrows > maxBorrows) {
        usersExceedingLimit.push({
          user,
          currentBorrows,
          maxBorrows,
          excess: currentBorrows - maxBorrows
        });
      }
    }

    if (usersExceedingLimit.length === 0) {
      console.log('✅ No users exceeding borrowing limit found!');
      return;
    }

    console.log(`⚠️  Found ${usersExceedingLimit.length} users exceeding their borrowing limit:\n`);
    
    for (const { user, currentBorrows, maxBorrows, excess } of usersExceedingLimit) {
      console.log(`  - ${user.firstName} ${user.lastName} (${user.id}):`);
      console.log(`    Current: ${currentBorrows} / Max: ${maxBorrows} (Excess: ${excess})`);
    }

    console.log('\n🔧 Fixing overlapping borrows...\n');

    // Process each user with excess borrows
    for (const { user, currentBorrows, maxBorrows, excess } of usersExceedingLimit) {
      console.log(`\n📚 Processing ${user.firstName} ${user.lastName} (${user.id})...`);
      
      // Get all active transactions for this user, ordered by borrow date (oldest first)
      const allTransactions = await prisma.borrowtransaction.findMany({
        where: {
          userId: user.id,
          returnDate: null // Only unreturned books
        },
        include: {
          book: {
            select: {
              id: true,
              title: true
            }
          },
          bookcopy: {
            select: {
              id: true,
              copyNumber: true,
              status: true
            }
          }
        },
        orderBy: {
          borrowDate: 'asc' // Oldest first - we'll keep the oldest ones
        }
      });

      console.log(`  Found ${allTransactions.length} active transactions`);

      // Keep the first maxBorrows transactions (oldest ones)
      const keepTransactions = allTransactions.slice(0, maxBorrows);
      const excessTransactions = allTransactions.slice(maxBorrows);

      console.log(`  Keeping ${keepTransactions.length} transactions (oldest)`);
      console.log(`  Need to fix ${excessTransactions.length} excess transactions`);

      // For each excess transaction, try to find a user without current borrows
      for (const excessTx of excessTransactions) {
        console.log(`\n  🔄 Processing excess transaction: ${excessTx.id}`);
        console.log(`     Book: ${excessTx.book.title}`);
        console.log(`     Borrow Date: ${excessTx.borrowDate}`);

        // Try to find a user of the same role with no current borrows
        const availableUsers = await prisma.user.findMany({
          where: {
            role: user.role,
            status: 'ACTIVE',
            id: { not: user.id } // Don't assign back to the same user
          },
          include: {
            _count: {
              select: {
                borrowtransaction: {
                  where: {
                    returnDate: null
                  }
                }
              }
            }
          }
        });

        // Find users with available borrowing capacity
        const usersWithCapacity = availableUsers.filter(u => {
          const maxBorrowsForUser = u.role === 'STUDENT' ? 3 : u.role === 'TEACHER' ? 10 : 20;
          return u._count.borrowtransaction < maxBorrowsForUser;
        });

        if (usersWithCapacity.length > 0) {
          // Assign to a random user with capacity
          const targetUser = usersWithCapacity[Math.floor(Math.random() * usersWithCapacity.length)];
          const targetMaxBorrows = targetUser.role === 'STUDENT' ? 3 : targetUser.role === 'TEACHER' ? 10 : 20;
          const targetCurrentBorrows = targetUser._count.borrowtransaction;

          if (targetCurrentBorrows < targetMaxBorrows) {
            console.log(`     ✅ Reassigning to: ${targetUser.firstName} ${targetUser.lastName} (${targetUser.id})`);
            console.log(`        Target user current borrows: ${targetCurrentBorrows} / ${targetMaxBorrows}`);
            
            // Update transaction to new user
            await prisma.borrowtransaction.update({
              where: { id: excessTx.id },
              data: {
                userId: targetUser.id
              }
            });

            console.log(`     ✅ Transaction reassigned successfully`);
          } else {
            // If no user has capacity, mark as returned (might be a duplicate/invalid transaction)
            console.log(`     ⚠️  No available users with capacity. Marking as returned (possible duplicate/invalid)`);
            
            // Use a transaction to ensure data consistency
            await prisma.$transaction(async (tx) => {
              // Update transaction to mark as returned
              await tx.borrowtransaction.update({
                where: { id: excessTx.id },
                data: {
                  returnDate: excessTx.borrowDate, // Set return date to borrow date (invalid transaction)
                  status: 'RETURNED'
                }
              });

              // Update book copy status back to AVAILABLE only if it's still BORROWED
              const currentCopy = await tx.bookcopy.findUnique({
                where: { id: excessTx.bookCopyId }
              });
              
              if (currentCopy && currentCopy.status === 'BORROWED') {
                await tx.bookcopy.update({
                  where: { id: excessTx.bookCopyId },
                  data: {
                    status: 'AVAILABLE'
                  }
                });
              }
            });

            console.log(`     ✅ Transaction marked as returned`);
          }
        } else {
          // No users available, mark as returned
          console.log(`     ⚠️  No available users found. Marking as returned (possible duplicate/invalid)`);
          
          // Use a transaction to ensure data consistency
          await prisma.$transaction(async (tx) => {
            // Update transaction to mark as returned
            await tx.borrowtransaction.update({
              where: { id: excessTx.id },
              data: {
                returnDate: excessTx.borrowDate, // Set return date to borrow date
                status: 'RETURNED'
              }
            });

            // Update book copy status back to AVAILABLE only if it's still BORROWED
            const currentCopy = await tx.bookcopy.findUnique({
              where: { id: excessTx.bookCopyId }
            });
            
            if (currentCopy && currentCopy.status === 'BORROWED') {
              await tx.bookcopy.update({
                where: { id: excessTx.bookCopyId },
                data: {
                  status: 'AVAILABLE'
                }
              });
            }
          });

          console.log(`     ✅ Transaction marked as returned`);
        }
      }
    }

    console.log('\n✅ Fix completed! Verifying results...\n');

    // Verify the fix
    const verifyUsers = await prisma.user.findMany({
      where: {
        role: { in: ['STUDENT', 'TEACHER'] },
        status: 'ACTIVE'
      },
      include: {
        _count: {
          select: {
            borrowtransaction: {
              where: {
                returnDate: null
              }
            }
          }
        }
      }
    });

    const stillExceeding = verifyUsers.filter(u => {
      const maxBorrows = u.role === 'STUDENT' ? 3 : u.role === 'TEACHER' ? 10 : 20;
      return u._count.borrowtransaction > maxBorrows;
    });

    if (stillExceeding.length === 0) {
      console.log('✅ All users are now within their borrowing limits!');
    } else {
      console.log(`⚠️  ${stillExceeding.length} users still exceeding limit:`);
      for (const u of stillExceeding) {
        const maxBorrows = u.role === 'STUDENT' ? 3 : u.role === 'TEACHER' ? 10 : 20;
        console.log(`  - ${u.firstName} ${u.lastName}: ${u._count.borrowtransaction} / ${maxBorrows}`);
      }
    }

  } catch (error) {
    console.error('❌ Error fixing overlapping borrows:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
fixOverlappingBorrows()
  .then(() => {
    console.log('\n✅ Script completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
  });

