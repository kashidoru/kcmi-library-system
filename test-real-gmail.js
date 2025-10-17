// Test script for real Gmail validation
const testRealGmail = async (email) => {
  try {
    console.log(`\nTesting real Gmail: ${email}`);
    
    // Test 1: Email probe API
    console.log('Step 1: Testing email probe API...');
    const probeResponse = await fetch('http://localhost:3000/api/email/probe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const probeResult = await probeResponse.json();
    console.log(`Email probe result: ${probeResult.deliverable ? '✅ VALID' : '❌ INVALID'}`);
    if (!probeResult.deliverable) {
      console.log(`Error: ${probeResult.error || probeResult.message}`);
    }
    
    // Test 2: User creation API
    console.log('Step 2: Testing user creation API...');
    const formData = new FormData();
    formData.append('firstName', 'Test');
    formData.append('lastName', 'RealGmail');
    formData.append('email', email);
    formData.append('password', 'password123');
    formData.append('role', 'STUDENT');
    formData.append('idNumber', 'REALGMAIL001');
    formData.append('rosterStatus', 'Not Found in Roster');
    
    const userResponse = await fetch('http://localhost:3000/api/users', {
      method: 'POST',
      body: formData,
    });
    
    const userResult = await userResponse.json();
    console.log(`User creation result: ${userResponse.ok ? '✅ SUCCESS' : '❌ FAILED'}`);
    if (!userResponse.ok) {
      console.log(`Error: ${userResult.error}`);
    } else {
      console.log(`User created with status: ${userResult.status}`);
    }
    
  } catch (error) {
    console.error('❌ Test error:', error.message);
  }
};

// Test with your real Gmail address
const realGmailTests = [
  'jadelawrence13@gmail.com',  // Your real Gmail
  'john.doe@gmail.com',        // Another real-looking Gmail
  'test123@gmail.com',         // Name + numbers (should be allowed now)
  'fake123456@gmail.com',      // Obviously fake
  'asdfghjkl123456789@gmail.com'  // Gibberish
];

console.log('🧪 REAL GMAIL VALIDATION TEST\n');

realGmailTests.forEach((email, index) => {
  console.log(`\n=== Test Case ${index + 1} ===`);
  testRealGmail(email);
});
