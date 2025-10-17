// Test script for invalid Gmail addresses
const testInvalidGmail = async (email) => {
  try {
    console.log(`\nTesting invalid Gmail: ${email}`);
    
    const response = await fetch('http://localhost:3000/api/email/probe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });
    
    const result = await response.json();
    console.log(`Status: ${response.status}`);
    console.log(`Deliverable: ${result.deliverable}`);
    console.log(`Error: ${result.error || 'None'}`);
    console.log(`Message: ${result.message || 'None'}`);
    console.log(`Skipped: ${result.skipped || false}`);
    
    if (result.deliverable === false) {
      console.log('✅ Correctly detected as invalid');
    } else {
      console.log('❌ Should have been detected as invalid');
    }
    
  } catch (error) {
    console.error(`❌ Error testing ${email}:`, error.message);
  }
};

// Test cases with obviously invalid Gmail addresses
const invalidGmailTests = [
  'asdfghjkl123456789@gmail.com',        // Gibberish Gmail
  'nonexistent12345@gmail.com',          // Random Gmail
  'test123456789@gmail.com',             // Random Gmail
  'invaliduser123@gmail.com',            // Random Gmail
  'fakeemail123@gmail.com',              // Random Gmail
  'gmaiI.com@test.com',                  // Gmail typo in domain
  'test@gmaiI.com',                      // Gmail typo
  'test@gma1l.com',                      // Gmail typo
  'test@gmial.com',                      // Gmail typo
  'test@gamil.com',                      // Gmail typo
  'test@gmal.com',                       // Gmail typo
  'test@gmai.com',                       // Gmail typo
  'test@gmaill.com',                     // Gmail typo
  'invalid-email',                       // Invalid format
  'test@',                              // Invalid format
  'test@yahoo.com',                     // Non-Gmail (should be skipped)
];

console.log('Testing Invalid Gmail Detection...\n');

invalidGmailTests.forEach(email => {
  testInvalidGmail(email);
});
