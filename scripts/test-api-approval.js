const fetch = require('node-fetch').default;

async function testApiApproval() {
  try {
    console.log('Testing API approval endpoint...');
    
    // First, get a pending request
    const response = await fetch('http://localhost:3000/api/book-requests');
    const requests = await response.json();
    
    const pendingRequest = requests.find(req => req.status === 'PENDING');
    
    if (!pendingRequest) {
      console.log('No pending requests found');
      return;
    }
    
    console.log('Found pending request:', pendingRequest.id);
    
    // Test the approval API
    const approvalResponse = await fetch(`http://localhost:3000/api/book-requests/${pendingRequest.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        status: 'APPROVED',
        reviewedBy: 'api_test_librarian',
        notes: 'Test approval from API script',
        adminStatus: 'FORWARDED_TO_ADMIN',
      }),
    });
    
    console.log('API Response status:', approvalResponse.status);
    
    if (approvalResponse.ok) {
      const result = await approvalResponse.json();
      console.log('Approval successful!');
      console.log('Updated request:', result);
    } else {
      const error = await approvalResponse.json();
      console.log('Approval failed:', error);
    }
    
  } catch (error) {
    console.error('Error testing API approval:', error);
  }
}

testApiApproval();
