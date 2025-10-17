// Test script for fake Gmail detection
const testFakeGmailDetection = async (email, expectedResult) => {
  try {
    console.log(`\nTesting: ${email}`);
    console.log(`Expected: ${expectedResult}`);
    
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
    
    const isValid = result.deliverable === true;
    const shouldBeValid = expectedResult === 'valid';
    
    if (isValid === shouldBeValid) {
      console.log('✅ CORRECT: Validation result matches expectation');
    } else {
      console.log('❌ INCORRECT: Validation result does not match expectation');
    }
    
  } catch (error) {
    console.error(`❌ Error testing ${email}:`, error.message);
  }
};

// Test cases for fake Gmail detection
const testCases = [
  // Obviously fake patterns
  { email: 'asdfghjkl123456789@gmail.com', expected: 'invalid' },
  { email: 'test123456789@gmail.com', expected: 'invalid' },
  { email: 'fake123456@gmail.com', expected: 'invalid' },
  { email: 'dummy123456@gmail.com', expected: 'invalid' },
  { email: 'temp123456@gmail.com', expected: 'invalid' },
  { email: 'sample123456@gmail.com', expected: 'invalid' },
  { email: 'qwerty123456@gmail.com', expected: 'invalid' },
  { email: 'random123456@gmail.com', expected: 'invalid' },
  { email: 'generated123456@gmail.com', expected: 'invalid' },
  
  // Suspicious patterns
  { email: '123456789@gmail.com', expected: 'invalid' },
  { email: 'ab123456789@gmail.com', expected: 'invalid' },
  { email: 'abc123456789@gmail.com', expected: 'invalid' },
  { email: 'abcdefghij123@gmail.com', expected: 'invalid' },
  { email: 'a123456789@gmail.com', expected: 'invalid' },
  { email: 'ab123456789@gmail.com', expected: 'invalid' },
  
  // Valid-looking emails (these might still be fake but harder to detect)
  { email: 'john.doe@gmail.com', expected: 'valid' },
  { email: 'jane.smith123@gmail.com', expected: 'valid' },
  { email: 'mike.wilson@gmail.com', expected: 'valid' },
  
  // Invalid formats
  { email: 'invalid-email', expected: 'invalid' },
  { email: 'test@', expected: 'invalid' },
  { email: 'test@gmaiI.com', expected: 'invalid' },
  
  // Non-Gmail (should be skipped)
  { email: 'test@yahoo.com', expected: 'valid' },
  { email: 'test@outlook.com', expected: 'valid' },
];

console.log('🧪 FAKE GMAIL DETECTION TEST\n');

testCases.forEach((testCase, index) => {
  console.log(`\n=== Test Case ${index + 1} ===`);
  testFakeGmailDetection(testCase.email, testCase.expected);
});
