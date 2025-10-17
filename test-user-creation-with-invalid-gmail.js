// Test script for user creation with invalid Gmail addresses
const testUserCreationWithInvalidGmail = async (userData) => {
  try {
    console.log(`\nTesting user creation with invalid Gmail:`, userData);
    
    // Step 1: Email validation (as done in frontend)
    console.log('Step 1: Email validation...');
    const emailResponse = await fetch('http://localhost:3000/api/email/probe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userData.email }),
    });
    const emailData = await emailResponse.json();
    console.log('Email validation result:', emailData);
    
    if (!emailResponse.ok || emailData.deliverable === false) {
      console.log('❌ Email validation failed - user should see error dialog');
      console.log('Error message:', emailData.message || emailData.error);
      return;
    }
    
    // Step 2: Roster check
    console.log('Step 2: Roster check...');
    const rosterResponse = await fetch(`http://localhost:3000/api/roster/check?idNumber=${encodeURIComponent(userData.idNumber)}`);
    const rosterData = await rosterResponse.json();
    console.log('Roster check result:', rosterData);
    
    // Step 3: Create user
    console.log('Step 3: Creating user...');
    const formData = new FormData();
    formData.append('firstName', userData.firstName);
    formData.append('lastName', userData.lastName);
    formData.append('email', userData.email);
    formData.append('password', userData.password);
    formData.append('role', userData.role);
    formData.append('idNumber', userData.idNumber);
    formData.append('rosterStatus', 'Not Found in Roster');
    
    const userResponse = await fetch('http://localhost:3000/api/users', {
      method: 'POST',
      body: formData,
    });
    
    const userResult = await userResponse.json();
    console.log('User creation result:', {
      status: userResponse.status,
      success: userResponse.ok,
      userStatus: userResult.status
    });
    
    if (userResponse.ok) {
      console.log('✅ User created successfully (this should NOT happen for invalid Gmail)');
    } else {
      console.log('❌ User creation failed (this is expected for invalid Gmail):', userResult.error);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
};

// Test cases with invalid Gmail addresses
const invalidGmailTestCases = [
  {
    firstName: 'Invalid',
    lastName: 'Gmail1',
    email: 'asdfghjkl123456789@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'INVALID001'
  },
  {
    firstName: 'Invalid',
    lastName: 'Gmail2',
    email: 'test@gmaiI.com',  // Gmail typo
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'INVALID002'
  },
  {
    firstName: 'Invalid',
    lastName: 'Gmail3',
    email: 'invalid-email',  // Invalid format
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'INVALID003'
  }
];

console.log('Testing User Creation with Invalid Gmail Addresses...\n');

invalidGmailTestCases.forEach((testCase, index) => {
  console.log(`\n=== Invalid Gmail Test Case ${index + 1} ===`);
  testUserCreationWithInvalidGmail(testCase);
});
