const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function runMigration() {
  try {
    console.log('Starting database migration...');
    
    // Add the new columns to the book table
    console.log('Adding new columns...');
    await prisma.$executeRaw`
      ALTER TABLE \`book\` 
      ADD COLUMN \`shelfLocationPrefix\` VARCHAR(50) NOT NULL DEFAULT 'Fi' COMMENT 'Shelf location prefix (Fi, Fi/HS, Fi/E, Fi/K, Fi/senH)',
      ADD COLUMN \`courseProgram\` VARCHAR(50) NULL COMMENT 'Course program (BEED, BSED, etc.)',
      ADD COLUMN \`isBorrowable\` BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Whether book can be borrowed (false for reference/periodicals)'
    `;
    
    console.log('Columns added successfully!');
    
    // Update existing books to set appropriate shelf location prefixes
    console.log('Mapping existing shelf locations to prefixes...');
    
    await prisma.$executeRaw`
      UPDATE \`book\` SET \`shelfLocationPrefix\` = 'Fi' 
      WHERE \`shelfLocation\` LIKE 'CS-%' OR \`shelfLocation\` LIKE 'A1-%' OR \`shelfLocation\` LIKE 'SHELF-%'
    `;
    
    await prisma.$executeRaw`
      UPDATE \`book\` SET \`shelfLocationPrefix\` = 'Fi/HS' 
      WHERE \`shelfLocation\` LIKE 'HS-%' OR \`shelfLocation\` LIKE 'HIGH-%'
    `;
    
    await prisma.$executeRaw`
      UPDATE \`book\` SET \`shelfLocationPrefix\` = 'Fi/E' 
      WHERE \`shelfLocation\` LIKE 'ELEM-%' OR \`shelfLocation\` LIKE 'E-%'
    `;
    
    await prisma.$executeRaw`
      UPDATE \`book\` SET \`shelfLocationPrefix\` = 'Fi/K' 
      WHERE \`shelfLocation\` LIKE 'K-%' OR \`shelfLocation\` LIKE 'KINDER-%'
    `;
    
    await prisma.$executeRaw`
      UPDATE \`book\` SET \`shelfLocationPrefix\` = 'Fi/senH' 
      WHERE \`shelfLocation\` LIKE 'SENH-%' OR \`shelfLocation\` LIKE 'SENIOR-%'
    `;
    
    console.log('Shelf location prefixes mapped!');
    
    // Set course programs based on categories
    console.log('Setting course programs...');
    
    await prisma.$executeRaw`
      UPDATE \`book\` SET \`courseProgram\` = 'BEED' 
      WHERE \`category\` LIKE '%Elementary%' OR \`category\` LIKE '%Education%'
    `;
    
    await prisma.$executeRaw`
      UPDATE \`book\` SET \`courseProgram\` = 'BSED' 
      WHERE \`category\` LIKE '%Secondary%' OR \`category\` LIKE '%High School%'
    `;
    
    console.log('Course programs set!');
    
    // Set borrowable status
    console.log('Setting borrowable status...');
    
    await prisma.$executeRaw`
      UPDATE \`book\` SET \`isBorrowable\` = FALSE 
      WHERE \`category\` LIKE '%Reference%' OR \`category\` LIKE '%Periodical%'
    `;
    
    console.log('Borrowable status set!');
    
    // Verify the changes
    console.log('Verifying migration...');
    const stats = await prisma.$queryRaw`
      SELECT 
          COUNT(*) as total_books,
          COUNT(CASE WHEN shelfLocationPrefix = 'Fi' THEN 1 END) as college_books,
          COUNT(CASE WHEN shelfLocationPrefix = 'Fi/HS' THEN 1 END) as high_school_books,
          COUNT(CASE WHEN shelfLocationPrefix = 'Fi/E' THEN 1 END) as elementary_books,
          COUNT(CASE WHEN shelfLocationPrefix = 'Fi/K' THEN 1 END) as kindergarten_books,
          COUNT(CASE WHEN shelfLocationPrefix = 'Fi/senH' THEN 1 END) as senior_high_books,
          COUNT(CASE WHEN isBorrowable = TRUE THEN 1 END) as borrowable_books,
          COUNT(CASE WHEN isBorrowable = FALSE THEN 1 END) as reference_books
      FROM \`book\` 
      WHERE \`isArchived\` = FALSE
    `;
    
    console.log('Migration completed successfully!');
    console.log('Statistics:', stats[0]);
    
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

runMigration()
  .then(() => {
    console.log('Migration script completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration script failed:', error);
    process.exit(1);
  });
