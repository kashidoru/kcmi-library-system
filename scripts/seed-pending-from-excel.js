/*
 Seeds PENDING users (students/teachers) from an Excel file so they appear in Pending registration.
 Usage:
   node scripts/seed-pending-from-excel.js path/to/roster.xlsx
*/

const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');
const { PrismaClient } = require('@prisma/client');

async function main() {
  let filePath = process.argv[2];
  let abs;
  if (filePath) {
    abs = path.resolve(process.cwd(), filePath);
  } else {
    // Fallback search in project root
    const candidates = [
      path.resolve(process.cwd(), 'roster.xlsx'),
      path.resolve(process.cwd(), 'roster.xls'),
    ];
    abs = candidates.find(p => fs.existsSync(p));
    if (!abs) {
      console.error('No file path provided and no roster.xlsx/roster.xls found in project root.');
      console.error('Usage: node scripts/seed-pending-from-excel.js path/to/roster.xlsx');
      process.exit(1);
    }
  }
  if (!fs.existsSync(abs)) {
    console.error('File not found:', abs);
    process.exit(1);
  }
  const prisma = new PrismaClient();
  try {
    const wb = XLSX.read(fs.readFileSync(abs));
    const sheetName = wb.SheetNames[0];
    const ws = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });

    let created = 0;
    for (const row of rows) {
      const idNumber = String(row.idNumber || row.ID || row.Id || row['ID Number'] || '').trim();
      const roleRaw = String(row.role || row.Role || '').trim().toUpperCase();
      const firstName = String(row.firstName || row.FirstName || '').trim();
      const lastName = String(row.lastName || row.LastName || '').trim();
      const department = String(row.department || row.Department || '').trim() || null;
      const course = String(row.course || row.Course || '').trim() || null;
      const gradeLevel = String(row.gradeLevel || row.GradeLevel || '').trim() || null;

      if (!idNumber || !roleRaw || !firstName || !lastName) continue;
      if (!(roleRaw === 'STUDENT' || roleRaw === 'TEACHER')) continue;

      // fabricate unique email for seeding; real email can be edited later
      const email = `${idNumber.toLowerCase()}@seed.local`;

      // Skip if a user with same email already exists
      const exists = await prisma.user.findUnique({ where: { email } });
      if (exists) continue;

      await prisma.user.create({
        data: {
          id: `user_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,
          firstName,
          lastName,
          email,
          role: roleRaw,
          status: 'PENDING',
          idNumber,
          academicLevelType: roleRaw === 'STUDENT' ? null : undefined,
          gradeLevel: roleRaw === 'STUDENT' ? gradeLevel || undefined : undefined,
          course: roleRaw === 'STUDENT' ? course || undefined : undefined,
          department: roleRaw === 'TEACHER' ? department || undefined : undefined,
          dateCreated: new Date(),
        },
      });
      created++;
    }

    console.log(`Seed completed. Created ${created} pending users.`);
  } catch (e) {
    console.error('Seed failed:', e);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();


