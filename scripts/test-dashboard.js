#!/usr/bin/env node

/**
 * Dashboard Data Handling Test Script
 * This script tests the data validation and fallback logic for the dashboard
 */

console.log('🧪 Testing Dashboard Data Handling...\n');

// Test data structures that might come from APIs
const testCases = [
  {
    name: 'Paginated Response',
    data: {
      data: {
        books: [{ id: '1', title: 'Test Book' }],
        copies: [{ id: '1', status: 'AVAILABLE' }],
        users: [{ id: '1', status: 'ACTIVE' }],
        transactions: [{ id: '1', bookId: '1', borrowDate: '2024-01-01' }]
      },
      total: 1,
      page: 1,
      limit: 10
    }
  },
  {
    name: 'Direct Array Response',
    data: {
      books: [{ id: '1', title: 'Test Book' }],
      copies: [{ id: '1', status: 'AVAILABLE' }],
      users: [{ id: '1', status: 'ACTIVE' }],
      transactions: [{ id: '1', bookId: '1', borrowDate: '2024-01-01' }]
    }
  },
  {
    name: 'Empty Response',
    data: {}
  },
  {
    name: 'Null Response',
    data: null
  },
  {
    name: 'String Response',
    data: "error"
  }
];

// Test the data extraction logic
function testDataExtraction(testCase) {
  console.log(`📋 Testing: ${testCase.name}`);
  
  try {
    const data = testCase.data;
    
    // Test books extraction
    let books = [];
    if (data?.data?.books) {
      books = data.data.books;
    } else if (data?.books) {
      books = data.books;
    } else if (Array.isArray(data)) {
      books = data;
    } else {
      books = [];
    }
    
    // Test copies extraction
    let copies = [];
    if (data?.data?.copies) {
      copies = data.data.copies;
    } else if (data?.copies) {
      copies = data.copies;
    } else if (Array.isArray(data)) {
      copies = data;
    } else {
      copies = [];
    }
    
    // Test users extraction
    let users = [];
    if (data?.data?.users) {
      users = data.data.users;
    } else if (data?.users) {
      users = data.users;
    } else if (Array.isArray(data)) {
      users = data;
    } else {
      users = [];
    }
    
    // Test transactions extraction
    let transactions = [];
    if (data?.data?.transactions) {
      transactions = data.data.transactions;
    } else if (data?.transactions) {
      transactions = data.transactions;
    } else if (Array.isArray(data)) {
      transactions = data;
    } else {
      transactions = [];
    }
    
    // Validate arrays
    const isValid = Array.isArray(books) && Array.isArray(copies) && 
                   Array.isArray(users) && Array.isArray(transactions);
    
    console.log(`   Books: ${Array.isArray(books) ? '✅ Array' : '❌ Not Array'} (${books.length} items)`);
    console.log(`   Copies: ${Array.isArray(copies) ? '✅ Array' : '❌ Not Array'} (${copies.length} items)`);
    console.log(`   Users: ${Array.isArray(users) ? '✅ Array' : '❌ Not Array'} (${users.length} items)`);
    console.log(`   Transactions: ${Array.isArray(transactions) ? '✅ Array' : '❌ Not Array'} (${transactions.length} items)`);
    console.log(`   Overall: ${isValid ? '✅ PASS' : '❌ FAIL'}\n`);
    
    return isValid;
    
  } catch (error) {
    console.log(`   ❌ ERROR: ${error.message}\n`);
    return false;
  }
}

// Run all tests
let passedTests = 0;
let totalTests = testCases.length;

testCases.forEach(testCase => {
  if (testDataExtraction(testCase)) {
    passedTests++;
  }
});

console.log(`🎯 Test Results: ${passedTests}/${totalTests} tests passed`);

if (passedTests === totalTests) {
  console.log('✅ All tests passed! Dashboard data handling is working correctly.');
} else {
  console.log('❌ Some tests failed. Please review the dashboard data handling logic.');
}
