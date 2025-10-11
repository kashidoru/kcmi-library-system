const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

// Book data from the SQL file with short IDs
const booksData = [
  {
    id: 'bk001',
    title: 'Language in Literature 8: Afro-Asian Literature',
    author: 'Galvez, Nicolas M. [et.al.]',
    isbn: '978-971-07-3791-8',
    publisher: 'VIBAL Group, Inc.',
    year: '2016',
    edition: 'Revised Edition',
    category: 'Literature',
    ddcClassification: '800',
    callNumber: 'HS 892 L269 2016',
    shelfLocation: 'Shelf HS-1',
    pages: 624,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'qr-lang-lit-8-001',
    totalCopies: 2,
    availableCopies: 2,
    copies: [
      { id: 'cp001', copyNumber: 1, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf HS-1', qr: 'qr-copy-lang-lit-8-001' },
      { id: 'cp002', copyNumber: 2, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf HS-1', qr: 'qr-copy-lang-lit-8-002' }
    ]
  },
  {
    id: 'bk002',
    title: 'Pagpapahalaga sa Aking Kapwa II: Batayang Aklat sa Ikalawang Taon',
    author: 'Gabuya, Romeo S. [et.al.]',
    isbn: '971-07-1528-3',
    publisher: 'LG&M Corporation',
    year: '2000',
    edition: 'Bagong Edisyon',
    category: 'Values Education',
    ddcClassification: '100',
    callNumber: 'Fi HS 179.9 P149 2000',
    shelfLocation: 'Shelf HS-2',
    pages: 250,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'qr-pagpapahalaga-002',
    totalCopies: 1,
    availableCopies: 1,
    copies: [
      { id: 'cp003', copyNumber: 1, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf HS-2', qr: 'qr-copy-pagpapahalaga-001' }
    ]
  },
  {
    id: 'bk003',
    title: 'CYBER SCIENCE.rev 6: Worktext in Science and Technology',
    author: 'Adduru, Myrna Quilang',
    isbn: '978-971-23-9230-6',
    publisher: 'REX Book Store, Inc.',
    year: '2018',
    edition: 'Revised Edition',
    category: 'Science',
    ddcClassification: '500',
    callNumber: 'Fi E 500 Ad29 2018',
    shelfLocation: 'Shelf E-1',
    pages: 395,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'qr-cyber-science-003',
    totalCopies: 3,
    availableCopies: 3,
    copies: [
      { id: 'cp004', copyNumber: 1, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf E-1', qr: 'qr-copy-cyber-science-001' },
      { id: 'cp005', copyNumber: 2, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf E-1', qr: 'qr-copy-cyber-science-002' },
      { id: 'cp006', copyNumber: 3, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf E-1', qr: 'qr-copy-cyber-science-003' }
    ]
  },
  {
    id: 'bk004',
    title: 'Bagong Filipino tungo sa globalisasyon K: Aklat sa wika at pagbasa',
    author: 'Trino, Rosemarie L. [et.al.]',
    isbn: 'N/A-004',
    publisher: 'Vibal Publishing',
    year: '2016',
    edition: 'First Edition',
    category: 'Language',
    ddcClassification: '400',
    callNumber: 'Fi K 499.2110 T737 2016',
    shelfLocation: 'Shelf E-K',
    pages: 186,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'qr-bagong-filipino-004',
    totalCopies: 2,
    availableCopies: 2,
    copies: [
      { id: 'cp007', copyNumber: 1, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf E-K', qr: 'qr-copy-bagong-filipino-001' },
      { id: 'cp008', copyNumber: 2, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf E-K', qr: 'qr-copy-bagong-filipino-002' }
    ]
  },
  {
    id: 'bk005',
    title: 'Bahaghari 4 (Pagbasa): Batayang aklat sa Filipino 4',
    author: 'Milambiling, Ruben M. [et.al.]',
    isbn: 'N/A-005',
    publisher: 'Students\' Power Publishing',
    year: '2013',
    edition: 'First Edition',
    category: 'Language',
    ddcClassification: '400',
    callNumber: 'Fi E 499.2110 M590 2013',
    shelfLocation: 'Shelf E-4',
    pages: 298,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'qr-bahaghari-005',
    totalCopies: 1,
    availableCopies: 1,
    copies: [
      { id: 'cp009', copyNumber: 1, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf E-4', qr: 'qr-copy-bahaghari-001' }
    ]
  },
  {
    id: 'bk006',
    title: 'General Mathematics for Senior High School',
    author: 'Santos, Maria L. [et.al.]',
    isbn: '978-971-07-4000-1',
    publisher: 'Phoenix Publishing House',
    year: '2020',
    edition: 'First Edition',
    category: 'Mathematics',
    ddcClassification: '510',
    callNumber: 'Fi/senH 510 S237 2020',
    shelfLocation: 'Shelf senH-1',
    pages: 450,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'qr-math-senior-006',
    totalCopies: 2,
    availableCopies: 2,
    copies: [
      { id: 'cp010', copyNumber: 1, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf senH-1', qr: 'qr-copy-math-senior-001' },
      { id: 'cp011', copyNumber: 2, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf senH-1', qr: 'qr-copy-math-senior-002' }
    ]
  },
  {
    id: 'bk007',
    title: 'College English: Communication Skills',
    author: 'Cruz, Juan P. [et.al.]',
    isbn: '978-971-07-4500-5',
    publisher: 'C & E Publishing',
    year: '2019',
    edition: 'Second Edition',
    category: 'Language',
    ddcClassification: '400',
    callNumber: 'Fi-college 400 C957 2019',
    shelfLocation: 'Shelf College-1',
    pages: 380,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'qr-college-english-007',
    totalCopies: 3,
    availableCopies: 3,
    copies: [
      { id: 'cp012', copyNumber: 1, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf College-1', qr: 'qr-copy-college-english-001' },
      { id: 'cp013', copyNumber: 2, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf College-1', qr: 'qr-copy-college-english-002' },
      { id: 'cp014', copyNumber: 3, condition: 'GOOD', status: 'AVAILABLE', location: 'Shelf College-1', qr: 'qr-copy-college-english-003' }
    ]
  }
];

async function insertBooks() {
  try {
    console.log('🚀 Starting book insertion process...\n');

    let totalBooks = 0;
    let totalCopies = 0;

    for (const bookData of booksData) {
      // Check if book already exists
      const existingBook = await prisma.book.findUnique({
        where: { id: bookData.id }
      });

      if (existingBook) {
        console.log(`⚠️  Book ${bookData.id} already exists: ${bookData.title}`);
        continue;
      }

      // Create the book
      const book = await prisma.book.create({
        data: {
          id: bookData.id,
          title: bookData.title,
          author: bookData.author,
          isbn: bookData.isbn,
          publisher: bookData.publisher,
          year: bookData.year,
          edition: bookData.edition,
          category: bookData.category,
          ddcClassification: bookData.ddcClassification,
          callNumber: bookData.callNumber,
          shelfLocation: bookData.shelfLocation,
          pages: bookData.pages,
          condition: bookData.condition,
          availabilityStatus: bookData.availabilityStatus,
          qrCode: bookData.qrCode,
          totalCopies: bookData.totalCopies,
          availableCopies: bookData.availableCopies
        }
      });

      console.log(`✅ Created book: ${book.id} - ${book.title}`);

      // Create copies for this book
      for (const copyData of bookData.copies) {
        const copy = await prisma.bookcopy.create({
          data: {
            id: copyData.id,
            bookId: book.id,
            copyNumber: copyData.copyNumber,
            condition: copyData.condition,
            status: copyData.status,
            location: copyData.location,
            qr: copyData.qr,
            dateAcquired: new Date(),
            lastUpdated: new Date()
          }
        });

        console.log(`  📖 Created copy: ${copy.id} (Copy #${copy.copyNumber})`);
        totalCopies++;
      }

      totalBooks++;
    }

    console.log('\n🎉 Book insertion completed successfully!');
    console.log(`📚 Total books created: ${totalBooks}`);
    console.log(`📖 Total copies created: ${totalCopies}`);
    console.log('\n📋 Summary:');
    console.log('- Language in Literature 8: Afro-Asian Literature (2 copies)');
    console.log('- Pagpapahalaga sa Aking Kapwa II (1 copy)');
    console.log('- CYBER SCIENCE.rev 6 (3 copies)');
    console.log('- Bagong Filipino tungo sa globalisasyon K (2 copies)');
    console.log('- Bahaghari 4 (Pagbasa) (1 copy)');
    console.log('- General Mathematics for Senior High School (2 copies)');
    console.log('- College English: Communication Skills (3 copies)');

  } catch (error) {
    console.error('❌ Error inserting books:', error);
  } finally {
    await prisma.$disconnect();
  }
}

insertBooks();
