const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testApproveRequest() {
  try {
    console.log('Testing approval process...');
    
    // Get a pending request
    const pendingRequest = await prisma.bookrequest.findFirst({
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
    
    if (!pendingRequest) {
      console.log('No pending requests found');
      return;
    }
    
    console.log('Found pending request:', pendingRequest.id);
    console.log('Current status:', pendingRequest.status);
    
    // Approve the request
    const updatedRequest = await prisma.bookrequest.update({
      where: { id: pendingRequest.id },
      data: {
        status: 'APPROVED',
        reviewedBy: 'test_librarian',
        notes: 'Test approval from script',
        adminStatus: 'FORWARDED_TO_ADMIN',
        dateReviewed: new Date(),
      },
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
    
    console.log('Request approved successfully!');
    console.log('New status:', updatedRequest.status);
    console.log('Reviewed by:', updatedRequest.reviewedBy);
    console.log('Date reviewed:', updatedRequest.dateReviewed);
    
    // Check approved requests count
    const approvedCount = await prisma.bookrequest.count({
      where: { status: 'APPROVED' },
    });
    
    console.log(`Total approved requests: ${approvedCount}`);
    
  } catch (error) {
    console.error('Error testing approval:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testApproveRequest();
