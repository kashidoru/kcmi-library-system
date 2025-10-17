// Comprehensive test for the complete validation flow
const testCompleteFlow = async (testCase) => {
  try {
    console.log(`\n=== Testing: ${testCase.name} ===`);
    console.log(`Email: ${testCase.email}`);
    console.log(`Expected: ${testCase.expectedResult}`);
    
    // Step 1: Email validation
    console.log('Step 1: Email validation...');
    const emailResponse = await fetch('http://localhost:3000/api/email/probe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testCase.email }),
    });
    const emailData = await emailResponse.json();
    
    const emailValid = emailResponse.ok && emailData.deliverable === true;
    console.log(`Email validation: ${emailValid ? '✅ PASS' : '❌ FAIL'}`);
    if (!emailValid) {
      console.log(`Error: ${emailData.error || emailData.message}`);
    }
    
    if (!emailValid && testCase.expectedResult === 'should_fail') {
      console.log('✅ CORRECT: Email validation failed as expected');
      return;
    }
    
    if (!emailValid && testCase.expectedResult === 'should_pass') {
      console.log('❌ INCORRECT: Email validation failed when it should have passed');
      return;
    }
    
    // Step 2: Roster check
    console.log('Step 2: Roster check...');
    const rosterResponse = await fetch(`http://localhost:3000/api/roster/check?idNumber=${encodeURIComponent(testCase.idNumber)}`);
    const rosterData = await rosterResponse.json();
    console.log(`Roster check: ${rosterData.found ? 'Found' : 'Not Found'}`);
    
    // Step 3: User creation
    console.log('Step 3: User creation...');
    const formData = new FormData();
    formData.append('firstName', testCase.firstName);
    formData.append('lastName', testCase.lastName);
    formData.append('email', testCase.email);
    formData.append('password', testCase.password);
    formData.append('role', testCase.role);
    formData.append('idNumber', testCase.idNumber);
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
    if (testCase.expectedResult === 'should_fail' && !emailValid) {
      console.log('✅ TEST PASSED: Invalid email correctly rejected');
    } else if (testCase.expectedResult === 'should_pass' && emailValid && userCreated) {
      console.log('✅ TEST PASSED: Valid email and user creation successful');
    } else {
      console.log('❌ TEST FAILED: Unexpected result');
    }
    
  } catch (error) {
    console.error('❌ Test error:', error.message);
  }
};

// Test cases
const testCases = [
  {
    name: 'Valid Gmail',
    firstName: 'Valid',
    lastName: 'Gmail',
    email: 'valid@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'VALID001',
    expectedResult: 'should_pass'
  },
  {
    name: 'Gmail Typo',
    firstName: 'Typo',
    lastName: 'Gmail',
    email: 'test@gmaiI.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'TYPO001',
    expectedResult: 'should_fail'
  },
  {
    name: 'Invalid Format',
    firstName: 'Invalid',
    lastName: 'Format',
    email: 'invalid-email',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'INVALID001',
    expectedResult: 'should_fail'
  },
  {
    name: 'Non-Gmail',
    firstName: 'Non',
    lastName: 'Gmail',
    email: 'test@yahoo.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'NONGMAIL001',
    expectedResult: 'should_pass'
  },
  {
    name: 'Gibberish Gmail',
    firstName: 'Gibberish',
    lastName: 'Gmail',
    email: 'asdfghjkl123456789@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'GIBBERISH001',
    expectedResult: 'should_fail' // This might still pass due to Gmail's permissive SMTP
  }
];

console.log('🧪 COMPREHENSIVE VALIDATION FLOW TEST\n');

testCases.forEach((testCase, index) => {
  testCompleteFlow(testCase);
});
