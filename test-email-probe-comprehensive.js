// Comprehensive test script for email probe API
const testEmailProbe = async (email) => {
  try {
    const response = await fetch('http://localhost:3000/api/email/probe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });
    
    const result = await response.json();
    console.log(`Email: ${email}`);
    console.log(`Status: ${response.status}`);
    console.log(`Deliverable: ${result.deliverable}`);
    console.log(`Skipped: ${result.skipped || false}`);
    console.log(`Message: ${result.message || 'No message'}`);
    console.log('---');
  } catch (error) {
    console.error(`Error testing ${email}:`, error.message);
  }
};

// Test cases with more comprehensive scenarios
const testEmails = [
  'test@gmail.com',                    // Valid Gmail (should be deliverable)
  'nonexistent12345@gmail.com',        // Invalid Gmail (should be non-deliverable)
  'asdfghjkl123456789@gmail.com',      // Gibberish Gmail (should be non-deliverable)
  'test@yahoo.com',                    // Non-Gmail (should be skipped)
  'test@outlook.com',                  // Non-Gmail (should be skipped)
  'invalid-email',                     // Invalid format (should be skipped)
  'test@',                            // Invalid format (should be skipped)
  'gmaiI.com@test.com',               // Gmail typo (should be skipped)
  'test@googlemail.com',              // Gmail alias (should be probed)
];

console.log('Testing Email Probe API - Comprehensive Test...\n');

testEmails.forEach(email => {
  testEmailProbe(email);
});
