const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function addNewEmail() {
  try {
    console.log('Adding new email to database...');
    
    // Add a new user with the email renzmariscal031417@gmail.com
    const newUser = await prisma.$executeRaw`
      INSERT INTO user (id, firstName, lastName, email, passwordHash, role, status, dateCreated)
      VALUES (
        'renz_001',
        'Renz',
        'Mariscal',
        'renzmariscal031417@gmail.com',
        '$2b$10$defaultpasswordhashhere',
        'ADMIN',
        'ACTIVE',
        NOW()
      )
    `;
    
    console.log('New user added successfully!');
    console.log('Email: renzmariscal031417@gmail.com');
    console.log('Role: ADMIN');
    console.log('Status: ACTIVE');
    
  } catch (error) {
    console.error('Error adding new email:', error);
  } finally {
    await prisma.$disconnect();
  }
}

addNewEmail();
