const http = require('http');

function testBooksAPI() {
  console.log('Testing Books API...\n');

  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/books',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json'
    }
  };

  const req = http.request(options, (res) => {
    console.log(`Status: ${res.statusCode}`);
    console.log(`Headers: ${JSON.stringify(res.headers, null, 2)}\n`);

    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });

    res.on('end', () => {
      try {
        const response = JSON.parse(data);
        console.log('=== API RESPONSE ===');
        console.log(`Success: ${response.success}`);
        console.log(`Total books: ${response.data?.books?.length || 0}`);
        
        if (response.data?.books && response.data.books.length > 0) {
          const book = response.data.books[0];
          console.log('\n=== SAMPLE BOOK DATA ===');
          console.log(`Title: ${book.title}`);
          console.log(`Author: ${book.author}`);
          console.log(`Category: ${book.category}`);
          console.log(`DDC: ${book.ddcClassification}`);
          console.log(`Call Number: ${book.callNumber}`);
          console.log(`Shelf Location: ${book.shelfLocation}`);
          console.log(`Edition: ${book.edition}`);
          console.log(`Pages: ${book.pages}`);
          console.log(`Condition: ${book.condition}`);
          console.log(`Availability: ${book.availabilityStatus}`);
          console.log(`Total Copies: ${book.totalCopies}`);
          console.log(`Available Copies: ${book.availableCopies}`);
          console.log(`Copies Array: ${Array.isArray(book.copies) ? book.copies.length : 'Not an array'}`);
          
          if (Array.isArray(book.copies) && book.copies.length > 0) {
            console.log('\n=== SAMPLE COPY DATA ===');
            const copy = book.copies[0];
            console.log(`Copy ID: ${copy.id}`);
            console.log(`Copy Number: ${copy.copyNumber}`);
            console.log(`Status: ${copy.status}`);
            console.log(`Condition: ${copy.condition}`);
            console.log(`Location: ${copy.location}`);
          }
        }

        // Check for missing fields
        if (response.data?.books) {
          const missingFields = [];
          response.data.books.forEach((book, index) => {
            if (!book.category || book.category === 'Uncategorized') missingFields.push(`${index}: missing category`);
            if (!book.ddcClassification || book.ddcClassification === '000.0') missingFields.push(`${index}: missing DDC`);
            if (!book.callNumber || book.callNumber === 'UNKNOWN') missingFields.push(`${index}: missing call number`);
            if (!book.shelfLocation || book.shelfLocation === 'UNKNOWN') missingFields.push(`${index}: missing location`);
            if (!book.edition || book.edition === '1st Edition') missingFields.push(`${index}: missing edition`);
            if (!book.pages || book.pages === 0) missingFields.push(`${index}: missing pages`);
          });
          
          if (missingFields.length > 0) {
            console.log('\n=== MISSING FIELDS ===');
            missingFields.forEach(field => console.log(`- ${field}`));
          } else {
            console.log('\n✅ All books have complete information!');
          }
        }

      } catch (error) {
        console.error('Error parsing response:', error);
        console.log('Raw response:', data);
      }
    });
  });

  req.on('error', (error) => {
    console.error('Request error:', error);
  });

  req.end();
}

// Test both web and mobile formats
function testBothFormats() {
  console.log('=== TESTING WEB FORMAT ===');
  testBooksAPI();
  
  setTimeout(() => {
    console.log('\n\n=== TESTING MOBILE FORMAT ===');
    const mobileOptions = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/books?format=mobile',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const mobileReq = http.request(mobileOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          console.log(`Mobile API Status: ${res.statusCode}`);
          console.log(`Mobile books returned: ${response.data?.books?.length || 0}`);
          
          if (response.data?.books && response.data.books.length > 0) {
            const book = response.data.books[0];
            console.log('\n=== MOBILE BOOK SAMPLE ===');
            console.log(`Title: ${book.title}`);
            console.log(`Subject: ${book.subject}`);
            console.log(`DDC: ${book.ddc}`);
            console.log(`Location: ${book.location}`);
            console.log(`Availability: ${book.availability}`);
          }
        } catch (error) {
          console.error('Error parsing mobile response:', error);
        }
      });
    });

    mobileReq.on('error', (error) => {
      console.error('Mobile request error:', error);
    });

    mobileReq.end();
  }, 1000);
}

testBothFormats();
