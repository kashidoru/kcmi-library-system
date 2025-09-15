const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function seedStudentBorrows() {
  try {
    console.log('📚 Seeding borrows for student: Jade Lawrence Arcenal...')

    // Try to find student by name (case-insensitive) or email if known
    const student = await prisma.user.findFirst({
      where: {
        role: 'STUDENT',
        status: 'ACTIVE',
        AND: [
          { firstName: { contains: 'Jade' } },
          { lastName: { contains: 'Arcenal' } }
        ]
      }
    })

    if (!student) {
      console.log('❌ Student not found (Jade Lawrence Arcenal). Please ensure the account exists and is ACTIVE.')
      process.exit(1)
    }
    console.log('✅ Found student:', student.firstName, student.lastName, student.id)

    // Pick two available book copies
    const copies = await prisma.bookcopy.findMany({
      where: { status: 'AVAILABLE' },
      select: { id: true, bookId: true },
      take: 2
    })

    if (copies.length < 2) {
      console.log('❌ Not enough AVAILABLE copies to create 2 borrows. Add more copies first.')
      process.exit(1)
    }

    const now = new Date()

    // Borrow 1: overdue by 1 day (dueDate yesterday)
    const borrowDate1 = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000) // 10 days ago
    const dueDate1 = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000) // 1 day ago

    const tx1 = await prisma.borrowtransaction.create({
      data: {
        id: `borrow_${Date.now()}_1`,
        userId: student.id,
        bookId: copies[0].bookId,
        bookCopyId: copies[0].id,
        borrowDate: borrowDate1,
        dueDate: dueDate1,
        status: 'ACTIVE',
        initialCondition: 'GOOD'
      }
    })

    // Mark copy as borrowed
    await prisma.bookcopy.update({
      where: { id: copies[0].id },
      data: { status: 'BORROWED' }
    })

    console.log('✅ Created overdue borrow transaction:', tx1.id)

    // Borrow 2: active, due in 7 days
    const borrowDate2 = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000) // 3 days ago
    const dueDate2 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) // in 7 days

    const tx2 = await prisma.borrowtransaction.create({
      data: {
        id: `borrow_${Date.now()}_2`,
        userId: student.id,
        bookId: copies[1].bookId,
        bookCopyId: copies[1].id,
        borrowDate: borrowDate2,
        dueDate: dueDate2,
        status: 'ACTIVE',
        initialCondition: 'GOOD'
      }
    })

    await prisma.bookcopy.update({
      where: { id: copies[1].id },
      data: { status: 'BORROWED' }
    })

    console.log('✅ Created active borrow transaction:', tx2.id)

    console.log('\n📊 Summary:')
    console.log('- Student:', `${student.firstName} ${student.lastName}`)
    console.log('- Overdue borrow (1 day):', tx1.id)
    console.log('- Active borrow (due in 7 days):', tx2.id)

  } catch (err) {
    console.error('❌ Seeding failed:', err)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

seedStudentBorrows()

