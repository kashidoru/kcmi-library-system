// Test script for web creation Gmail validation
const testWebCreationGmailValidation = async (userData) => {
  try {
    console.log(`\nTesting web creation with Gmail validation:`);
    console.log(`Email: ${userData.email}`);
    console.log(`Expected: ${userData.expectedResult}`);
    
    // Step 1: Email validation (as done in frontend handleAdd)
    console.log('Step 1: Gmail validation...');
    const emailResponse = await fetch('http://localhost:3000/api/email/probe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userData.email }),
    });
    const emailData = await emailResponse.json();
    
    const emailValid = emailResponse.ok && emailData.deliverable === true;
    console.log(`Email validation result: ${emailValid ? '✅ VALID' : '❌ INVALID'}`);
    
    if (!emailValid) {
      console.log(`Error message: ${emailData.message || emailData.error}`);
      console.log('✅ CORRECT: Email validation failed as expected - user should see error dialog');
      return;
    }
    
    // Step 2: Roster check (as done in frontend)
    console.log('Step 2: Roster check...');
    const rosterResponse = await fetch(`http://localhost:3000/api/roster/check?idNumber=${encodeURIComponent(userData.idNumber)}`);
    const rosterData = await rosterResponse.json();
    console.log(`Roster check: ${rosterData.found ? 'Found' : 'Not Found'}`);
    
    // Step 3: User creation (as done in frontend)
    console.log('Step 3: User creation...');
    const formData = new FormData();
    formData.append('firstName', userData.firstName);
    formData.append('lastName', userData.lastName);
    formData.append('email', userData.email);
    formData.append('password', userData.password);
    formData.append('role', userData.role);
    formData.append('idNumber', userData.idNumber);
    formData.append('rosterStatus', rosterData.found ? 'Found in Roster' : 'Not Found in Roster');
    
    const userResponse = await fetch('http://localhost:3000/api/users', {
      method: 'POST',
      body: formData,
    });
    
    const userResult = await userResponse.json();
    const userCreated = userResponse.ok;
    console.log(`User creation: ${userCreated ? '✅ SUCCESS' : '❌ FAILED'}`);
    
    if (userCreated) {
      console.log(`User status: ${userResult.status}`);
      console.log(`Roster matched: ${userResult.rosterMatched}`);
    } else {
      console.log(`Error: ${userResult.error}`);
    }
    
    // Evaluate results
    if (userData.expectedResult === 'should_fail' && !emailValid) {
      console.log('✅ TEST PASSED: Invalid Gmail correctly rejected');
    } else if (userData.expectedResult === 'should_pass' && emailValid && userCreated) {
      console.log('✅ TEST PASSED: Valid Gmail and user creation successful');
    } else {
      console.log('❌ TEST FAILED: Unexpected result');
    }
    
  } catch (error) {
    console.error('❌ Test error:', error.message);
  }
};

// Test cases for web creation Gmail validation
const webCreationTestCases = [
  {
    firstName: 'Web',
    lastName: 'User1',
    email: 'fake123456@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'WEB001',
    expectedResult: 'should_fail'
  },
  {
    firstName: 'Web',
    lastName: 'User2',
    email: 'asdfghjkl123456789@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'WEB002',
    expectedResult: 'should_fail'
  },
  {
    firstName: 'Web',
    lastName: 'User3',
    email: 'john.doe@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'WEB003',
    expectedResult: 'should_pass'
  },
  {
    firstName: 'Web',
    lastName: 'User4',
    email: 'test@yahoo.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'WEB004',
    expectedResult: 'should_pass'
  }
];

console.log('🧪 WEB CREATION GMAIL VALIDATION TEST\n');

webCreationTestCases.forEach((testCase, index) => {
  console.log(`\n=== Web Creation Test Case ${index + 1} ===`);
  testWebCreationGmailValidation(testCase);
});
