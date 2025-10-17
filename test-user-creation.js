// Test script for complete user creation flow
const testUserCreation = async (userData) => {
  try {
    console.log(`\nTesting user creation with:`, userData);
    
    // Test 1: Check roster first (if student/teacher)
    if (userData.role === 'STUDENT' || userData.role === 'TEACHER') {
      console.log('Step 1: Checking roster...');
      const rosterResponse = await fetch(`http://localhost:3000/api/roster/check?idNumber=${encodeURIComponent(userData.idNumber)}`);
      const rosterData = await rosterResponse.json();
      console.log('Roster check result:', rosterData);
    }
    
    // Test 2: Check email probe
    console.log('Step 2: Checking email deliverability...');
    const emailResponse = await fetch('http://localhost:3000/api/email/probe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userData.email }),
    });
    const emailData = await emailResponse.json();
    console.log('Email probe result:', emailData);
    
    // Test 3: Create user
    console.log('Step 3: Creating user...');
    const formData = new FormData();
    formData.append('firstName', userData.firstName);
    formData.append('lastName', userData.lastName);
    formData.append('email', userData.email);
    formData.append('password', userData.password);
    formData.append('role', userData.role);
    if (userData.idNumber) {
      formData.append('idNumber', userData.idNumber);
    }
    if (userData.rosterStatus) {
      formData.append('rosterStatus', userData.rosterStatus);
    }
    
    const userResponse = await fetch('http://localhost:3000/api/users', {
      method: 'POST',
      body: formData,
    });
    
    const userResult = await userResponse.json();
    console.log('User creation result:', {
      status: userResponse.status,
      success: userResponse.ok,
      data: userResult
    });
    
    if (userResponse.ok) {
      console.log('✅ User created successfully');
    } else {
      console.log('❌ User creation failed:', userResult.error);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
};

// Test cases
const testCases = [
  {
    firstName: 'Test',
    lastName: 'User',
    email: 'test@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'STU001',
    rosterStatus: 'Not Found in Roster'
  },
  {
    firstName: 'Invalid',
    lastName: 'Gmail',
    email: 'asdfghjkl123456789@gmail.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'STU002',
    rosterStatus: 'Not Found in Roster'
  },
  {
    firstName: 'NonGmail',
    lastName: 'User',
    email: 'test@yahoo.com',
    password: 'password123',
    role: 'STUDENT',
    idNumber: 'STU003',
    rosterStatus: 'Not Found in Roster'
  }
];

console.log('Testing Complete User Creation Flow...\n');

testCases.forEach((testCase, index) => {
  console.log(`\n=== Test Case ${index + 1} ===`);
  testUserCreation(testCase);
});
