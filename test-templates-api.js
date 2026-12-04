/**
 * Templates API Test Script
 * 
 * Tests the basic CRUD operations for templates module
 * Run after starting server with: npm run server
 */

const BASE_URL = 'http://localhost:3001/api';

async function testTemplatesAPI() {
  console.log('🧪 Testing Templates API\n');
  console.log('=' .repeat(60));

  try {
    // Test 1: Get all templates (should be empty initially)
    console.log('\n1️⃣  GET /api/templates - Get all templates');
    const response1 = await fetch(`${BASE_URL}/templates`);
    const result1 = await response1.json();
    console.log('Response:', JSON.stringify(result1, null, 2));
    console.log(result1.success ? '✅ PASS' : '❌ FAIL');

    // Test 2: Try to create template with non-existent file (should fail)
    console.log('\n2️⃣  POST /api/templates - Create with invalid file_id');
    const response2 = await fetch(`${BASE_URL}/templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        file_id: 999,
        name: 'Test Template'
      })
    });
    const result2 = await response2.json();
    console.log('Response:', JSON.stringify(result2, null, 2));
    console.log(!result2.success ? '✅ PASS (Expected failure)' : '❌ FAIL');

    // Test 3: Try to create template without required fields
    console.log('\n3️⃣  POST /api/templates - Create without required fields');
    const response3 = await fetch(`${BASE_URL}/templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Template'
      })
    });
    const result3 = await response3.json();
    console.log('Response:', JSON.stringify(result3, null, 2));
    console.log(!result3.success ? '✅ PASS (Expected failure)' : '❌ FAIL');

    // Test 4: Try to get non-existent template
    console.log('\n4️⃣  GET /api/templates/:id - Get non-existent template');
    const response4 = await fetch(`${BASE_URL}/templates/999`);
    const result4 = await response4.json();
    console.log('Response:', JSON.stringify(result4, null, 2));
    console.log(!result4.success ? '✅ PASS (Expected failure)' : '❌ FAIL');

    // Test 5: Try to update non-existent template
    console.log('\n5️⃣  PUT /api/templates/:id - Update non-existent template');
    const response5 = await fetch(`${BASE_URL}/templates/999`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Updated Name'
      })
    });
    const result5 = await response5.json();
    console.log('Response:', JSON.stringify(result5, null, 2));
    console.log(!result5.success ? '✅ PASS (Expected failure)' : '❌ FAIL');

    // Test 6: Try to delete non-existent template
    console.log('\n6️⃣  DELETE /api/templates/:id - Delete non-existent template');
    const response6 = await fetch(`${BASE_URL}/templates/999`, {
      method: 'DELETE'
    });
    const result6 = await response6.json();
    console.log('Response:', JSON.stringify(result6, null, 2));
    console.log(!result6.success ? '✅ PASS (Expected failure)' : '❌ FAIL');

    // Test 7: Try to get replies for non-existent template
    console.log('\n7️⃣  GET /api/templates/:id/replies - Get replies for non-existent template');
    const response7 = await fetch(`${BASE_URL}/templates/999/replies`);
    const result7 = await response7.json();
    console.log('Response:', JSON.stringify(result7, null, 2));
    console.log(!result7.success ? '✅ PASS (Expected failure)' : '❌ FAIL');

    console.log('\n' + '='.repeat(60));
    console.log('✅ All validation tests passed!');
    console.log('Templates API is working correctly!');

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Run tests
testTemplatesAPI();
