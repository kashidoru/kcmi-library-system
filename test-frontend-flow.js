// Test script for frontend validation flow
const testFrontendFlow = async (userData) => {
  try {
    console.log(`\nTesting frontend flow with:`, userData);
    
    // Step 1: Email validation (as done in frontend)
    console.log('Step 1: Frontend email validation...');
    const emailResponse = await fetch('http://localhost:3000/api/email/probe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userData.email }),
    });
    const emailData = await emailResponse.json();
    console.log('Email validation result:', emailData);
    
    if (!emailResponse.ok || emailData.deliverable === false) {
      console.log('❌ Email validation failed - user should see error dialog');
      return;
    }
    
    // Step 2: Roster check (as done in frontend)
    console.log('Step 2: Frontend roster check...');
    const rosterResponse = await fetch(`http://localhost:3000/api/roster/check?idNumber=${encodeURIComponent(userData.idNumber)}`);
    const rosterData = await rosterResponse.json();
    console.log('Roster check result:', rosterData);
    
    // Step 3: Simulate dialog decision
    let enrollmentStatus = 'Not Found in Roster';
    if (rosterData.found) {
      enrollmentStatus = rosterData.enrollmentStatus || 'Found in Roster';
    }
    console.log('Dialog would show:', enrollmentStatus);
    
    // Step 4: Create user with roster status
    console.log('Step 3: Creating user with roster status...');
    const formData = new FormData();
    formData.append('firstName', userData.firstName);
    formData.append('lastName', userData.lastName);
    formData.append('email', userData.email);
    formData.append('password', userData.password);
    formData.append('role', userData.role);
    formData.append('idNumber', userData.idNumber);
    formData.append('rosterStatus', enrollmentStatus);
    
    const userResponse = await fetch('http://localhost:3000/api/users', {
      method: 'POST',
      body: formData,
    });
    
    const userResult = await userResponse.json();
    console.log('User creation result:', {
      status: userResponse.status,
      success: userResponse.ok,
      userStatus: userResult.status,
      rosterMatched: userResult.rosterMatched
    });
    
    if (userResponse.ok) {
      console.log('✅ User created successfully');
      console.log(`Expected status: ${enrollmentStatus === 'Not Found in Roster' ? 'PENDING' : 'ACTIVE'}`);
      console.log(`Actual status: ${userResult.status}`);
    } else {
      console.log('❌ User creation failed:', userResult.error);
    }
    
  } catch (error) {
    console.error('❌ Frontend flow test failed:', error.message);
  }
};

// Test cases for frontend flow
const frontendTestCases = [
  {
    firstName: 'Frontend',
    lastName: 'User1',
    email: 'frontend1@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'FRONTEND001'
  },
  {
    firstName: 'Frontend',
    lastName: 'User2',
    email: 'invalidfrontend123456@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'FRONTEND002'
  },
  {
    firstName: 'Frontend',
    lastName: 'User3',
    email: 'frontend3@yahoo.com',
    password: 'password123',
    role: 'TEACHER',
    idNumber: 'FRONTEND003'
  }
];

console.log('Testing Frontend Validation Flow...\n');

frontendTestCases.forEach((testCase, index) => {
  console.log(`\n=== Frontend Test Case ${index + 1} ===`);
  testFrontendFlow(testCase);
});
