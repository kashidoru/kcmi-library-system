const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function run() {
  const librarianEmail = 'kashidoru13@gmail.com'
  const librarianPassword = 'jadelawrence13'
  try {
    let user = await prisma.user.findUnique({ where: { email: librarianEmail } })
    const passwordHash = await bcrypt.hash(librarianPassword, 10)
    if (!user) {
      user = await prisma.user.create({
        data: {
          id: 'admin-kashidoru',
          firstName: 'Kashidoru',
          lastName: 'Admin',
          email: librarianEmail,
          role: 'LIBRARIAN',
          status: 'ACTIVE',
          passwordHash,
        },
      })
      console.log('✅ Librarian created:', user.email)
    } else {
      await prisma.user.update({ where: { id: user.id }, data: { status: 'ACTIVE', passwordHash } })
      console.log('✅ Librarian updated:', user.email)
    }
  } catch (e) {
    console.error('❌ Failed to create/update librarian:', e)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

run()
