const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function revertApprovedRequests() {
  try {
    console.log('Reverting some approved requests back to pending for testing...');
    
    // Get approved requests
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
    
    console.log(`Found ${approvedRequests.length} approved requests`);
    
    if (approvedRequests.length === 0) {
      console.log('No approved requests to revert');
      return;
    }
    
    // Revert the first approved request back to pending
    const requestToRevert = approvedRequests[0];
    
    console.log(`Reverting request: ${requestToRevert.id} - ${requestToRevert.bookTitle}`);
    
    const revertedRequest = await prisma.bookrequest.update({
      where: { id: requestToRevert.id },
      data: {
        status: 'PENDING',
        reviewedBy: null,
        notes: null,
        adminStatus: null,
        dateReviewed: null,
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
    
    console.log('Request reverted successfully!');
    console.log('New status:', revertedRequest.status);
    console.log('Reviewed by:', revertedRequest.reviewedBy);
    
    // Check counts
    const pendingCount = await prisma.bookrequest.count({
      where: { status: 'PENDING' },
    });
    
    const approvedCount = await prisma.bookrequest.count({
      where: { status: 'APPROVED' },
    });
    
    console.log(`Total pending requests: ${pendingCount}`);
    console.log(`Total approved requests: ${approvedCount}`);
    
  } catch (error) {
    console.error('Error reverting approved requests:', error);
  } finally {
    await prisma.$disconnect();
  }
}

revertApprovedRequests();
