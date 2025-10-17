// Test script for backend Gmail validation
const testBackendGmailValidation = async (userData) => {
  try {
    console.log(`\nTesting backend Gmail validation:`);
    console.log(`Email: ${userData.email}`);
    console.log(`Expected: ${userData.expectedResult}`);
    
    // Create user directly via API (bypassing frontend validation)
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
    console.log(`API Response Status: ${userResponse.status}`);
    console.log(`API Response:`, userResult);
    
    const userCreated = userResponse.ok;
    const shouldBeValid = userData.expectedResult === 'should_pass';
    
    if (userCreated === shouldBeValid) {
      console.log('✅ CORRECT: Backend validation result matches expectation');
      if (userCreated) {
        console.log(`User created with status: ${userResult.status}`);
      } else {
        console.log(`User creation blocked: ${userResult.error}`);
      }
    } else {
      console.log('❌ INCORRECT: Backend validation result does not match expectation');
    }
    
  } catch (error) {
    console.error('❌ Test error:', error.message);
  }
};

// Test cases for backend Gmail validation
const backendTestCases = [
  {
    firstName: 'Backend',
    lastName: 'Test1',
    email: 'fake123456@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'BACKEND001',
    expectedResult: 'should_fail'
  },
  {
    firstName: 'Backend',
    lastName: 'Test2',
    email: 'asdfghjkl123456789@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'BACKEND002',
    expectedResult: 'should_fail'
  },
  {
    firstName: 'Backend',
    lastName: 'Test3',
    email: 'test123456@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'BACKEND003',
    expectedResult: 'should_fail'
  },
  {
    firstName: 'Backend',
    lastName: 'Test4',
    email: 'john.doe@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'BACKEND004',
    expectedResult: 'should_pass'
  },
  {
    firstName: 'Backend',
    lastName: 'Test5',
    email: 'test@yahoo.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'BACKEND005',
    expectedResult: 'should_pass'
  }
];

console.log('🧪 BACKEND GMAIL VALIDATION TEST\n');

backendTestCases.forEach((testCase, index) => {
  console.log(`\n=== Backend Test Case ${index + 1} ===`);
  testBackendGmailValidation(testCase);
});
