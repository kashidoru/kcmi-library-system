import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export async function POST() {
  try {
    // Check if admin already exists
    const existingAdmin = await prisma.user.findFirst({
      where: {
        email: 'admin@kcmi.edu.ph',
        role: 'ADMIN'
      }
    });

    if (existingAdmin) {
      return NextResponse.json({ 
        message: 'Admin user already exists',
        user: existingAdmin 
      });
    }

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const adminUser = await prisma.user.create({
      data: {
        id: 'admin-' + Date.now(),
        firstName: 'System',
        lastName: 'Administrator',
        email: 'admin@kcmi.edu.ph',
        role: 'ADMIN',
        status: 'ACTIVE',
        passwordHash: hashedPassword,
        qrCode: 'ADMIN-QR-' + Date.now(),
        dateCreated: new Date()
      }
    });

    return NextResponse.json({ 
      message: 'Admin user created successfully',
      user: {
        id: adminUser.id,
        email: adminUser.email,
        role: adminUser.role,
        password: 'admin123' // Temporary password
      }
    });

  } catch (error) {
    console.error('Error creating admin user:', error);
    return NextResponse.json(
      { error: 'Failed to create admin user' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
