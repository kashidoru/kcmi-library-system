// Test script for email probe API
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
    console.log(`Message: ${result.message || 'No message'}`);
    console.log('---');
  } catch (error) {
    console.error(`Error testing ${email}:`, error.message);
  }
};

// Test cases
const testEmails = [
  'test@gmail.com',           // Valid Gmail
  'nonexistent12345@gmail.com', // Invalid Gmail
  'test@yahoo.com',           // Non-Gmail (should skip probe)
  'invalid-email',            // Invalid format
];

console.log('Testing Email Probe API...\n');

testEmails.forEach(email => {
  testEmailProbe(email);
});
