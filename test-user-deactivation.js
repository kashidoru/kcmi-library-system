// Test script for user deactivation
const testUserDeactivation = async () => {
  try {
    console.log('Testing user deactivation...\n');
    
    // First, let's get a list of active users
    console.log('Step 1: Getting active users...');
    const usersResponse = await fetch('http://localhost:3000/api/users?status=ACTIVE&limit=5');
    const usersData = await usersResponse.json();
    
    if (!usersResponse.ok || !usersData.users || usersData.users.length === 0) {
      console.log('❌ No active users found to test deactivation');
      return;
    }
    
    const testUser = usersData.users[0];
    console.log(`Found test user: ${testUser.firstName} ${testUser.lastName} (${testUser.email})`);
    console.log(`Current status: ${testUser.status}`);
    
    // Step 2: Deactivate the user
    console.log('\nStep 2: Deactivating user...');
    const deactivateResponse = await fetch(`http://localhost:3000/api/users/${testUser.id}/deactivate`, {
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
    console.log(`Deactivation result:`, deactivateResult);
    
    if (deactivateResponse.ok) {
      console.log('✅ User deactivated successfully');
      
      // Step 3: Check if user is now in archive
      console.log('\nStep 3: Checking if user moved to archive...');
      const archiveResponse = await fetch('http://localhost:3000/api/users?status=INACTIVE&limit=10');
      const archiveData = await archiveResponse.json();
      
      if (archiveResponse.ok && archiveData.users) {
        const deactivatedUser = archiveData.users.find(u => u.id === testUser.id);
        if (deactivatedUser) {
          console.log('✅ User found in archive');
          console.log(`Archive status: ${deactivatedUser.status}`);
          console.log(`Deactivation reason: ${deactivatedUser.deactivationReason}`);
          console.log(`Deactivation date: ${deactivatedUser.deactivationDate}`);
        } else {
          console.log('❌ User not found in archive');
        }
      } else {
        console.log('❌ Failed to fetch archive users');
      }
      
      // Step 4: Check if user is no longer in active users
      console.log('\nStep 4: Checking if user removed from active users...');
      const activeResponse = await fetch('http://localhost:3000/api/users?status=ACTIVE&limit=10');
      const activeData = await activeResponse.json();
      
      if (activeResponse.ok && activeData.users) {
        const stillActiveUser = activeData.users.find(u => u.id === testUser.id);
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

console.log('🧪 USER DEACTIVATION TEST\n');
testUserDeactivation();
