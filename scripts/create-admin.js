const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createAdmin() {
  try {
    // Check if admin already exists
    const existingAdmin = await prisma.user.findFirst({
      where: {
        role: "ADMIN",
        status: "ACTIVE"
      }
    });

    if (existingAdmin) {
      console.log("Admin account already exists!");
      console.log("Email:", existingAdmin.email);
      console.log("Name:", existingAdmin.firstName, existingAdmin.lastName);
      return;
    }

    // Admin credentials
    const adminData = {
      firstName: "System",
      lastName: "Administrator",
      email: "admin@school.edu",
      password: "admin123", // This will be hashed
      role: "ADMIN",
      status: "ACTIVE"
    };

    // Hash password
    const hashedPassword = await bcrypt.hash(adminData.password, 12);

    // Create admin user
    const admin = await prisma.user.create({
      data: {
        id: `admin_${Date.now()}`,
        firstName: adminData.firstName,
        lastName: adminData.lastName,
        email: adminData.email,
        passwordHash: hashedPassword,
        role: adminData.role,
        status: adminData.status
      }
    });

    console.log("✅ Admin account created successfully!");
    console.log("📧 Email:", admin.email);
    console.log("🔑 Password:", adminData.password);
    console.log("👤 Name:", admin.firstName, admin.lastName);
    console.log("🔐 Role:", admin.role);
    console.log("\n⚠️  Please change the password after first login!");

  } catch (error) {
    console.error("❌ Error creating admin account:", error);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
