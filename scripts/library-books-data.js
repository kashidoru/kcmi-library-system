// Consolidated library book dataset with duplicate handling
// Combines books listed across legacy and fixed scripts, removes duplicates,
// and ensures each book entry includes the required fields for seeding.

const booksFromFixedScript = [
  {
    title: 'Values and Virtues III: Getting Work Done',
    author: 'Constantina S Arrogante, Erlinda A Bilog, Francisca R Reyes, Teresita T Tanching',
    isbn: '978-971-072599-1',
    publisher: 'VIBAL Publishing House, Inc.',
    year: '2010',
    edition: 'New Edition',
    category: 'Values Education',
    ddcClassification: '179.9',
    callNumber: '179.9 V249',
    shelfLocation: 'Values Section',
    pages: 298,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-VV-001'
  },
  {
    title: "Our World of MAPEH 3: Teacher's Manual and Resource Materials",
    author: 'Hazel P Copiaco, Alvenia P Palu-ay, Rufina A Darilag, Agripino G Darilag, Grace R Sumayo',
    isbn: '978-971-07-2900-5',
    publisher: 'VIBAL Publishing House, Inc.',
    year: '2013',
    edition: 'K to 12 Edition',
    category: 'Education',
    ddcClassification: '700',
    callNumber: '700 Ou7',
    shelfLocation: 'Education Section',
    pages: 104,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-MAPEH-001'
  },
  {
    title: 'Science and Technology for the Future 1: Integrated Science',
    author: 'Teresita A Amasol, Marina Balce, Elvira Galvez, Lourdes F Lozano',
    isbn: '971-48-0636-4',
    publisher: 'DIWA Learning Systems Inc.',
    year: '2003',
    edition: '1st Edition',
    category: 'Science',
    ddcClassification: '500',
    callNumber: '500 Am14',
    shelfLocation: 'Science Section',
    pages: 362,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-ST-001'
  },
  {
    title: 'Jose Rizal: Buhay, mga ginawa at mga sinulat ng isang henyo, manunulat, siyentipiko at pambansang bayani',
    author: 'Gregorio F Zaide, Sonia M Zaide',
    isbn: '971-642-044-7',
    publisher: 'All Nations Publishing',
    year: '2011',
    edition: '1st Edition',
    category: 'History',
    ddcClassification: '959.9092',
    callNumber: '959.9092 Z13',
    shelfLocation: 'History Section',
    pages: 545,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-RIZAL-001'
  },
  {
    title: 'National Development Via National Service Training Program - R.R. 9163',
    author: 'Sonia Gasilla Dela Cruz',
    isbn: '971-0412-05-1',
    publisher: 'Books Atbp. Publishing',
    year: '2010',
    edition: '1st Edition',
    category: 'Education',
    ddcClassification: '378.103',
    callNumber: '378.103 D372',
    shelfLocation: 'Education Section',
    pages: 366,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-NSTP-001'
  },
  {
    title: 'Multiple Intelligences in the Classroom',
    author: 'Thomas Armstrong',
    isbn: '978-1416607892',
    publisher: 'ASCD',
    year: '2009',
    edition: '3rd Edition',
    category: 'Education',
    ddcClassification: '370.1',
    callNumber: '370.1 Ar58',
    shelfLocation: 'Education Section',
    pages: 246,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-MI-001'
  },
  {
    title: 'Conceptual Math and Beyond 7',
    author: 'Reymond Anthony M Quan, Alberto M Madilo, Marc Paul G Fulgencio',
    isbn: '978-971-0581-64-1',
    publisher: 'Brilliant Creations Publishing, Inc.',
    year: '2015',
    edition: 'K to 12 Edition',
    category: 'Mathematics',
    ddcClassification: '510',
    callNumber: '510 Qu25',
    shelfLocation: 'Math Section',
    pages: 385,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-CM-001'
  },
  {
    title: 'World History',
    author: 'Mark Alvin M Cruz, Mark Andrew F Fietas, Michael M Mercado',
    isbn: '978-971-07-3463-4',
    publisher: 'VIBAL Group, Inc.',
    year: '2015',
    edition: '2015 Edition',
    category: 'History',
    ddcClassification: '909',
    callNumber: '909 C889',
    shelfLocation: 'History Section',
    pages: 472,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-WH-001'
  },
  {
    title: 'Introduction to Computer Science',
    author: 'John Smith, Jane Doe',
    isbn: '978-1234567890',
    publisher: 'Tech Publishing Inc.',
    year: '2023',
    edition: '2nd Edition',
    category: 'Computer Science',
    ddcClassification: '004',
    callNumber: '004 Sm52',
    shelfLocation: 'Computer Science Section',
    pages: 450,
    condition: 'EXCELLENT',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-CS-001'
  },
  {
    title: 'Advanced Mathematics',
    author: 'Dr. Maria Garcia, Prof. Robert Johnson',
    isbn: '978-0987654321',
    publisher: 'Math Publishers Ltd.',
    year: '2022',
    edition: '3rd Edition',
    category: 'Mathematics',
    ddcClassification: '510',
    callNumber: '510 Ga72',
    shelfLocation: 'Math Section',
    pages: 600,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-MATH-001'
  },
  {
    title: 'Modern Physics',
    author: 'Dr. Albert Einstein, Dr. Stephen Hawking',
    isbn: '978-1122334455',
    publisher: 'Physics World',
    year: '2021',
    edition: '1st Edition',
    category: 'Physics',
    ddcClassification: '530',
    callNumber: '530 Ei57',
    shelfLocation: 'Physics Section',
    pages: 800,
    condition: 'EXCELLENT',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-PHYS-001'
  }
];

const booksFromLegacyScript = [
  {
    title: 'World literature: Asian, African, Islamic and South American',
    author: 'Renato de Guzman Rosales',
    isbn: '978-0123456789',
    publisher: 'Katha Publishing',
    year: '2010',
    edition: '1st Edition',
    category: 'Literature',
    ddcClassification: '808',
    callNumber: '808 R710',
    shelfLocation: 'Literature Section',
    shelfLocationPrefix: 'Lit',
    pages: 372,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-WL-001'
  },
  {
    title: 'Values and Virtues III: Getting Work Done',
    author: 'Constantina S Arrogante, Erlinda A Bilog, Francisca R Reyes, Teresita T Tanching',
    isbn: '978-971-072599-1',
    publisher: 'VIBAL Publishing House, Inc.',
    year: '2010',
    edition: 'New Edition',
    category: 'Values Education',
    ddcClassification: '179.9',
    callNumber: '179.9 V249',
    shelfLocation: 'Values Section',
    shelfLocationPrefix: 'Val',
    pages: 298,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-VV-001',
    subtitle: 'Character development textbook focusing on responsibility and productivity.'
  },
  {
    title: "Our World of MAPEH 3: Teacher's Manual and Resource Materials",
    author: 'Hazel P Copiaco, Alvenia P Palu-ay, Rufina A Darilag, Agripino G Darilag, Grace R Sumayo',
    isbn: '978-971-07-2900-5',
    publisher: 'VIBAL Publishing House, Inc.',
    year: '2013',
    edition: 'K to 12 Edition',
    category: 'Education',
    ddcClassification: '700',
    callNumber: '700 Ou7',
    shelfLocation: 'Education Section',
    shelfLocationPrefix: 'Edu',
    pages: 104,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-MAPEH-001',
    subtitle: "Teacher's Manual and Resource Materials for MAPEH 3, covering Music, Arts, Physical Education, and Health."
  },
  {
    title: 'Science and Technology for the Future 1: Integrated Science',
    author: 'Teresita A Amasol, Marina Balce, Elvira Galvez, Lourdes F Lozano',
    isbn: '971-48-0636-4',
    publisher: 'DIWA Learning Systems Inc.',
    year: '2003',
    edition: '1st Edition',
    category: 'Science',
    ddcClassification: '500',
    callNumber: '500 Am14',
    shelfLocation: 'Science Section',
    shelfLocationPrefix: 'Sci',
    pages: 362,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-ST-001',
    subtitle: 'A comprehensive textbook covering integrated science and technology concepts, focusing on the Philippines context.'
  },
  {
    title: 'Jose Rizal: Buhay, mga ginawa at mga sinulat ng isang henyo, manunulat, siyentipiko at pambansang bayani',
    author: 'Gregorio F Zaide, Sonia M Zaide',
    isbn: '971-642-044-7',
    publisher: 'All Nations Publishing',
    year: '2011',
    edition: '1st Edition',
    category: 'History',
    ddcClassification: '959.9092',
    callNumber: '959.9092 Z13',
    shelfLocation: 'History Section',
    shelfLocationPrefix: 'His',
    pages: 545,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-RIZAL-001',
    subtitle: 'Comprehensive biography of Jose Rizal, covering his life, works, and writings as a genius, writer, scientist, and national hero.'
  },
  {
    title: 'National Development Via National Service Training Program - R.R. 9163',
    author: 'Sonia Gasilla Dela Cruz',
    isbn: '971-0412-05-1',
    publisher: 'Books Atbp. Publishing',
    year: '2010',
    edition: '1st Edition',
    category: 'Education',
    ddcClassification: '378.103',
    callNumber: '378.103 D372',
    shelfLocation: 'Education Section',
    shelfLocationPrefix: 'Edu',
    pages: 366,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-NSTP-001',
    subtitle: 'A comprehensive guide on national development through the National Service Training Program (NSTP) and Civic Welfare Training Service (CWTS) in the Philippines.'
  },
  {
    title: 'Multiple Intelligences in the Classroom',
    author: 'Thomas Armstrong',
    isbn: '978-1416607892',
    publisher: 'ASCD',
    year: '2009',
    edition: '3rd Edition',
    category: 'Education',
    ddcClassification: '370.1',
    callNumber: '370.1 Ar58',
    shelfLocation: 'Education Section',
    shelfLocationPrefix: 'Edu',
    pages: 246,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-MI-001',
    subtitle: 'A comprehensive guide to understanding and applying multiple intelligences in educational settings.'
  },
  {
    title: 'Conceptual Math and Beyond 7',
    author: 'Reymond Anthony M Quan, Alberto M Madilo, Marc Paul G Fulgencio',
    isbn: '978-971-0581-64-1',
    publisher: 'Brilliant Creations Publishing, Inc.',
    year: '2015',
    edition: 'K to 12 Edition',
    category: 'Mathematics',
    ddcClassification: '510',
    callNumber: '510 Qu25',
    shelfLocation: 'Math Section',
    shelfLocationPrefix: 'Mat',
    pages: 385,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-CM-001',
    subtitle: 'A textbook for K to 12 education covering conceptual mathematics, including problems, exercises, and teaching methodologies.'
  },
  {
    title: 'World History',
    author: 'Mark Alvin M Cruz, Mark Andrew F Fietas, Michael M Mercado',
    isbn: '978-971-07-3463-4',
    publisher: 'VIBAL Group, Inc.',
    year: '2015',
    edition: '2015 Edition',
    category: 'History',
    ddcClassification: '909',
    callNumber: '909 C889',
    shelfLocation: 'History Section',
    shelfLocationPrefix: 'His',
    pages: 472,
    condition: 'GOOD',
    availabilityStatus: 'AVAILABLE',
    qrCode: 'QR-WH-001',
    subtitle: 'A comprehensive textbook on world history, aligned with the K to 12 curriculum, featuring contributions from multiple authors and consultants.'
  }
];

function sanitizeString(value) {
  if (typeof value !== 'string') return value;
  return value.trim();
}

function scoreBook(book) {
  const fields = [
    'subtitle',
    'publisher',
    'year',
    'edition',
    'category',
    'ddcClassification',
    'callNumber',
    'shelfLocation',
    'shelfLocationPrefix',
    'pages',
    'condition',
    'availabilityStatus'
  ];

  return fields.reduce((score, field) => {
    const value = book[field];
    return value !== undefined && value !== null && `${value}`.trim() !== ''
      ? score + 1
      : score;
  }, 0);
}

function sanitizeBook(rawBook) {
  const book = { ...rawBook };
  delete book.id;
  delete book.totalCopies;
  delete book.availableCopies;
  delete book.isBorrowable;
  delete book.isArchived;

  book.title = sanitizeString(book.title);
  book.author = sanitizeString(book.author);
  book.isbn = sanitizeString(book.isbn);
  book.publisher = sanitizeString(book.publisher);
  book.year = sanitizeString(book.year);
  book.edition = sanitizeString(book.edition);
  book.category = sanitizeString(book.category);
  book.ddcClassification = sanitizeString(book.ddcClassification);
  book.callNumber = sanitizeString(book.callNumber);
  book.shelfLocation = sanitizeString(book.shelfLocation) || 'General Collection';
  const sanitizedPrefix = sanitizeString(book.shelfLocationPrefix);
  if (sanitizedPrefix && sanitizedPrefix.length > 0) {
    book.shelfLocationPrefix = sanitizedPrefix;
  } else {
    delete book.shelfLocationPrefix;
  }
  book.subtitle = sanitizeString(book.subtitle) || undefined;
  book.qrCode = sanitizeString(book.qrCode);

  if (!book.condition) {
    book.condition = 'GOOD';
  }

  if (!book.availabilityStatus) {
    book.availabilityStatus = 'AVAILABLE';
  }

  if (typeof book.pages === 'string') {
    const parsedPages = parseInt(book.pages, 10);
    if (!Number.isNaN(parsedPages)) {
      book.pages = parsedPages;
    }
  }

  return book;
}

function generateQrCodeFromTitle(title, fallbackIndex = 0) {
  const base = title
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toUpperCase();
  return fallbackIndex > 0 ? `${base}-${fallbackIndex}` : base;
}

function finalizeBooks(books) {
  const qrCodes = new Set();

  return books.map((book) => {
    const finalized = { ...book };
    if (!finalized.qrCode || finalized.qrCode.length === 0) {
      finalized.qrCode = generateQrCodeFromTitle(finalized.title || 'BOOK');
    }

    let candidate = finalized.qrCode;
    let counter = 1;
    while (qrCodes.has(candidate)) {
      candidate = generateQrCodeFromTitle(finalized.qrCode, counter);
      counter += 1;
    }
    finalized.qrCode = candidate;
    qrCodes.add(candidate);

    return finalized;
  });
}

function pickBetterBook(current, incoming) {
  if (!current) return incoming;
  const currentScore = scoreBook(current);
  const incomingScore = scoreBook(incoming);

  if (incomingScore > currentScore) {
    return incoming;
  }

  if (incomingScore === currentScore) {
    // Prefer entry that has an ISBN if the current one does not.
    if (!current.isbn && incoming.isbn) {
      return incoming;
    }

    // Prefer one with a subtitle when scores tie.
    if (!current.subtitle && incoming.subtitle) {
      return incoming;
    }
  }

  return current;
}

function getCombinedBookList() {
  const combined = new Map();
  const sources = [...booksFromFixedScript, ...booksFromLegacyScript];

  sources.forEach((rawBook) => {
    const book = sanitizeBook(rawBook);
    if (!book.title) {
      return;
    }

    const isbnKey = book.isbn ? book.isbn.toLowerCase() : null;
    const titleKey = book.title.toLowerCase();
    const key = isbnKey || titleKey;

    const existing = combined.get(key);
    const better = pickBetterBook(existing, book);
    combined.set(key, better);
  });

  const finalBooks = finalizeBooks(Array.from(combined.values()));

  return {
    books: finalBooks,
    stats: {
      sourceCount: sources.length,
      uniqueCount: finalBooks.length,
      duplicatesRemoved: sources.length - finalBooks.length
    }
  };
}

module.exports = {
  getCombinedBookList
};

