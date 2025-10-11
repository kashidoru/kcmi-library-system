const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createLibrarian() {
  try {
    // Check if librarian already exists
    const existingLibrarian = await prisma.user.findFirst({
      where: {
        email: "kashidour13@gmail.com"
      }
    });

    if (existingLibrarian) {
      console.log("❌ Librarian account already exists!");
      console.log("📧 Email:", existingLibrarian.email);
      console.log("👤 Name:", existingLibrarian.firstName, existingLibrarian.lastName);
      console.log("🔐 Role:", existingLibrarian.role);
      console.log("📊 Status:", existingLibrarian.status);
      return;
    }

    // Librarian credentials
    const librarianData = {
      firstName: "Kashidour",
      lastName: "Librarian",
      email: "kashidour13@gmail.com",
      password: "jadelawrence13", // This will be hashed
      role: "LIBRARIAN",
      status: "ACTIVE"
    };

    // Hash password
    const hashedPassword = await bcrypt.hash(librarianData.password, 12);

    // Create librarian user
    const librarian = await prisma.user.create({
      data: {
        id: `librarian_${Date.now()}`,
        firstName: librarianData.firstName,
        lastName: librarianData.lastName,
        email: librarianData.email,
        passwordHash: hashedPassword,
        role: librarianData.role,
        status: librarianData.status,
        librarianRole: "Senior Librarian"
      }
    });

    console.log("✅ Librarian account created successfully!");
    console.log("📧 Email:", librarian.email);
    console.log("🔑 Password:", librarianData.password);
    console.log("👤 Name:", librarian.firstName, librarian.lastName);
    console.log("🔐 Role:", librarian.role);
    console.log("📊 Status:", librarian.status);
    console.log("🏛️  Librarian Role:", librarian.librarianRole);
    console.log("\n🎉 Account is ready to use!");

  } catch (error) {
    console.error("❌ Error creating librarian account:", error);
  } finally {
    await prisma.$disconnect();
  }
}

createLibrarian();
