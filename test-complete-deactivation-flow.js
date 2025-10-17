// Test script for complete deactivation flow
const testCompleteDeactivationFlow = async () => {
  try {
    console.log('Testing complete deactivation flow...\n');
    
    // Step 1: Create a test user
    console.log('Step 1: Creating test user...');
    const formData = new FormData();
    formData.append('firstName', 'Test');
    formData.append('lastName', 'Deactivation');
    formData.append('email', 'testdeactivation@gmail.com');
    formData.append('password', 'password123');
    formData.append('role', 'STUDENT');
    formData.append('idNumber', 'DEACT001');
    formData.append('rosterStatus', 'Not Found in Roster');
    
    const createResponse = await fetch('http://localhost:3000/api/users', {
      method: 'POST',
      body: formData,
    });
    
    const createResult = await createResponse.json();
    console.log(`User creation status: ${createResponse.status}`);
    
    if (!createResponse.ok) {
      console.log('❌ Failed to create test user:', createResult.error);
      return;
    }
    
    console.log('✅ Test user created successfully');
    console.log(`User ID: ${createResult.id}`);
    console.log(`User status: ${createResult.status}`);
    
    // Step 2: Verify user is in active users
    console.log('\nStep 2: Verifying user is in active users...');
    const activeResponse = await fetch('http://localhost:3000/api/users?status=ACTIVE');
    const activeData = await activeResponse.json();
    
    if (activeResponse.ok && activeData.users) {
      const foundUser = activeData.users.find(u => u.id === createResult.id);
      if (foundUser) {
        console.log('✅ User found in active users');
      } else {
        console.log('❌ User not found in active users');
      }
    }
    
    // Step 3: Deactivate the user
    console.log('\nStep 3: Deactivating user...');
    const deactivateResponse = await fetch(`http://localhost:3000/api/users/${createResult.id}/deactivate`, {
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
    console.log(`Deactivation response: ${deactivateResponse.status}`);
    
    if (deactivateResponse.ok) {
      console.log('✅ User deactivated successfully');
      console.log(`New status: ${deactivateResult.status}`);
      console.log(`Deactivation reason: ${deactivateResult.deactivationReason}`);
      
      // Step 4: Verify user moved to archive
      console.log('\nStep 4: Verifying user moved to archive...');
      const archiveResponse = await fetch('http://localhost:3000/api/users?status=INACTIVE');
      const archiveData = await archiveResponse.json();
      
      if (archiveResponse.ok && archiveData.users) {
        const archivedUser = archiveData.users.find(u => u.id === createResult.id);
        if (archivedUser) {
          console.log('✅ User found in archive');
          console.log(`Archive status: ${archivedUser.status}`);
        } else {
          console.log('❌ User not found in archive');
        }
      }
      
      // Step 5: Verify user removed from active users
      console.log('\nStep 5: Verifying user removed from active users...');
      const activeResponse2 = await fetch('http://localhost:3000/api/users?status=ACTIVE');
      const activeData2 = await activeResponse2.json();
      
      if (activeResponse2.ok && activeData2.users) {
        const stillActiveUser = activeData2.users.find(u => u.id === createResult.id);
        if (!stillActiveUser) {
          console.log('✅ User correctly removed from active users');
        } else {
          console.log('❌ User still found in active users');
        }
      }
      
    } else {
      console.log('❌ User deactivation failed:', deactivateResult.error);
    }
    
  } catch (error) {
    console.error('❌ Test error:', error.message);
  }
};

console.log('🧪 COMPLETE DEACTIVATION FLOW TEST\n');
testCompleteDeactivationFlow();
