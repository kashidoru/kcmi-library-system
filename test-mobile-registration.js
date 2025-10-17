// Test script for mobile app registration flow
const testMobileRegistration = async (userData) => {
  try {
    console.log(`\nTesting mobile registration with:`, userData);
    
    // Simulate mobile app headers
    const headers = {
      'Content-Type': 'application/json',
      'x-client-type': 'mobile',
      'user-agent': 'okhttp/4.9.0'
    };
    
    // Test 1: Check email probe (should still work for Gmail)
    console.log('Step 1: Checking email deliverability...');
    const emailResponse = await fetch('http://localhost:3000/api/email/probe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userData.email }),
    });
    const emailData = await emailResponse.json();
    console.log('Email probe result:', emailData);
    
    // Test 2: Create user with mobile headers
    console.log('Step 2: Creating user via mobile...');
    const userResponse = await fetch('http://localhost:3000/api/users', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(userData),
    });
    
    const userResult = await userResponse.json();
    console.log('Mobile registration result:', {
      status: userResponse.status,
      success: userResponse.ok,
      data: userResult
    });
    
    if (userResponse.ok) {
      console.log('✅ Mobile user created successfully');
      console.log(`Status: ${userResult.status} (should be PENDING for mobile)`);
    } else {
      console.log('❌ Mobile registration failed:', userResult.error);
    }
    
  } catch (error) {
    console.error('❌ Mobile test failed:', error.message);
  }
};

// Test cases for mobile registration
const mobileTestCases = [
  {
    firstName: 'Mobile',
    lastName: 'User1',
    email: 'mobile1@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'MOBILE001'
  },
  {
    firstName: 'Mobile',
    lastName: 'User2',
    email: 'invalidmobile123456@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'MOBILE002'
  },
  {
    firstName: 'Mobile',
    lastName: 'User3',
    email: 'mobile3@yahoo.com',
    password: 'password123',
    role: 'TEACHER',
    idNumber: 'MOBILE003'
  }
];

console.log('Testing Mobile App Registration Flow...\n');

mobileTestCases.forEach((testCase, index) => {
  console.log(`\n=== Mobile Test Case ${index + 1} ===`);
  testMobileRegistration(testCase);
});
