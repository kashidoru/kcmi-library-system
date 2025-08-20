const fetch = require('node-fetch');

async function testBookAPIs() {
  const baseUrl = 'http://localhost:3000'; // Adjust if needed
  
  console.log('=== Testing Book APIs ===\n');
  
  try {
    // Test regular books API
    console.log('Testing /api/books...');
    const booksResponse = await fetch(`${baseUrl}/api/books`);
    const booksData = await booksResponse.json();
    
    console.log(`Regular books API returned ${booksData.length} books:`);
    booksData.forEach(book => {
      console.log(`- ${book.title} (ISBN: ${book.isbn}) - Archived: ${book.isArchived}`);
    });
    
    console.log('\n' + '='.repeat(50) + '\n');
    
    // Test archived books API
    console.log('Testing /api/books/archived...');
    const archivedResponse = await fetch(`${baseUrl}/api/books/archived`);
    const archivedData = await archivedResponse.json();
    
    console.log(`Archived books API returned ${archivedData.length} books:`);
    archivedData.forEach(book => {
      console.log(`- ${book.title} (ISBN: ${book.isbn}) - Archived: ${book.isArchived}`);
    });
    
    console.log('\n' + '='.repeat(50) + '\n');
    
    // Check for duplicates
    const regularBookIds = booksData.map(book => book.id);
    const archivedBookIds = archivedData.map(book => book.id);
    
    const duplicates = regularBookIds.filter(id => archivedBookIds.includes(id));
    
    if (duplicates.length > 0) {
      console.log(`⚠️  Found ${duplicates.length} books that appear in both APIs:`);
      duplicates.forEach(id => {
        const regularBook = booksData.find(book => book.id === id);
        const archivedBook = archivedData.find(book => book.id === id);
        console.log(`- ${regularBook.title} (ID: ${id})`);
        console.log(`  Regular API: isArchived = ${regularBook.isArchived}`);
        console.log(`  Archived API: isArchived = ${archivedBook.isArchived}`);
      });
    } else {
      console.log('✅ No duplicate books found between APIs');
    }
    
  } catch (error) {
    console.error('Error testing APIs:', error);
  }
}

testBookAPIs();
