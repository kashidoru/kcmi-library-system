const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testBookRequests() {
  try {
    console.log('Testing book requests...');
    
    // Check all book requests
    const allRequests = await prisma.bookrequest.findMany({
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            department: true,
          },
        },
      },
    });
    
    console.log(`Total book requests: ${allRequests.length}`);
    
    // Check pending requests
    const pendingRequests = await prisma.bookrequest.findMany({
      where: { status: 'PENDING' },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            department: true,
          },
        },
      },
    });
    
    console.log(`Pending requests: ${pendingRequests.length}`);
    
    // Check approved requests
    const approvedRequests = await prisma.bookrequest.findMany({
      where: { status: 'APPROVED' },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            department: true,
          },
        },
      },
    });
    
    console.log(`Approved requests: ${approvedRequests.length}`);
    
    if (pendingRequests.length > 0) {
      console.log('\nSample pending request:');
      console.log(JSON.stringify(pendingRequests[0], null, 2));
    }
    
    if (approvedRequests.length > 0) {
      console.log('\nSample approved request:');
      console.log(JSON.stringify(approvedRequests[0], null, 2));
    }
    
  } catch (error) {
    console.error('Error testing book requests:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testBookRequests();
