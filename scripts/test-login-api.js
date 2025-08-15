const fetch = require('node-fetch');

async function testLoginAPI() {
  try {
    console.log('Testing login API...\n');
    
    // Test with admin credentials
    const adminCredentials = {
      username: 'kashidoru13@gmail.com',
      password: 'admin123'
    };
    
    console.log('Testing admin login with:', adminCredentials);
    
    const response = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(adminCredentials)
    });
    
    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers.raw());
    
    const data = await response.text();
    console.log('Response body:', data);
    
    if (response.ok) {
      console.log('✅ Login API test successful!');
    } else {
      console.log('❌ Login API test failed!');
    }
    
  } catch (error) {
    console.error('❌ Login API test error:', error);
  }
}

testLoginAPI();
