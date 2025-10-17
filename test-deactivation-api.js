// Test script for deactivation API
const testDeactivationAPI = async () => {
  try {
    console.log('Testing deactivation API...\n');
    
    // Test with a known user ID (we'll use one from our previous tests)
    const testUserId = 'STU001'; // From our previous tests
    
    console.log(`Testing deactivation for user ID: ${testUserId}`);
    
    const deactivateResponse = await fetch(`http://localhost:3000/api/users/${testUserId}/deactivate`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deactivationReason: 'Test deactivation',
        deactivationNotes: 'Testing deactivation functionality'
      }),
    });
    
    const deactivateResult = await deactivateResponse.json();
    console.log(`Deactivation response status: ${deactivateResponse.status}`);
    console.log(`Deactivation result:`, deactivateResult);
    
    if (deactivateResponse.ok) {
      console.log('✅ Deactivation API working correctly');
      console.log(`User status: ${deactivateResult.status}`);
      console.log(`Deactivation reason: ${deactivateResult.deactivationReason}`);
    } else {
      console.log('❌ Deactivation API failed:', deactivateResult.error);
    }
    
  } catch (error) {
    console.error('❌ Test error:', error.message);
  }
};

console.log('🧪 DEACTIVATION API TEST\n');
testDeactivationAPI();
