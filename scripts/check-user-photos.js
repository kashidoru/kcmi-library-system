const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkUserPhotos() {
  try {
    console.log('🔍 Checking user photos in database...\n');
    
    // Get all users with their photo information
    const users = await prisma.user.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        studentPhoto: true,
        idPhoto: true,
        status: true
      }
    });

    console.log(`📊 Found ${users.length} users in database\n`);

    // Check users with photos
    const usersWithPhotos = users.filter(user => user.studentPhoto || user.idPhoto);
    const usersWithoutPhotos = users.filter(user => !user.studentPhoto && !user.idPhoto);

    console.log('✅ Users WITH photos:');
    if (usersWithPhotos.length > 0) {
      usersWithPhotos.forEach(user => {
        console.log(`  - ${user.firstName} ${user.lastName} (${user.role})`);
        if (user.studentPhoto) console.log(`    Student Photo: ${user.studentPhoto}`);
        if (user.idPhoto) console.log(`    ID Photo: ${user.idPhoto}`);
      });
    } else {
      console.log('  None found');
    }

    console.log('\n❌ Users WITHOUT photos:');
    if (usersWithoutPhotos.length > 0) {
      usersWithoutPhotos.forEach(user => {
        console.log(`  - ${user.firstName} ${user.lastName} (${user.role}) - ${user.status}`);
      });
    } else {
      console.log('  None found');
    }

    // Check specific student
    const student = users.find(user => user.role === 'STUDENT');
    if (student) {
      console.log(`\n🎓 Sample Student Details:`);
      console.log(`  Name: ${student.firstName} ${student.lastName}`);
      console.log(`  Email: ${student.email}`);
      console.log(`  Status: ${student.status}`);
      console.log(`  Student Photo: ${student.studentPhoto || 'NOT SET'}`);
      console.log(`  ID Photo: ${student.idPhoto || 'NOT SET'}`);
    }

  } catch (error) {
    console.error('❌ Error checking user photos:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserPhotos();
