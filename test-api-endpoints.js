/**
 * Test API Endpoints
 * 
 * Simple test script to verify all API endpoints are working
 * Run with: node test-api-endpoints.js
 */

async function testEndpoints() {
  const BASE_URL = 'http://localhost:3001';
  
  console.log('');
  console.log('='.repeat(60));
  console.log('🧪 Testing API Endpoints');
  console.log('='.repeat(60));
  console.log('');
  console.log('⚠️  Make sure server is running: npm run server');
  console.log('');

  const tests = [
    {
      name: 'Health Check',
      method: 'GET',
      url: `${BASE_URL}/health`,
    },
    {
      name: 'Get All Settings',
      method: 'GET',
      url: `${BASE_URL}/api/settings`,
    },
    {
      name: 'Get All Files',
      method: 'GET',
      url: `${BASE_URL}/api/files`,
    },
    {
      name: 'Get Pinned Files',
      method: 'GET',
      url: `${BASE_URL}/api/files/pinned`,
    },
    {
      name: 'Get All Original Faxes',
      method: 'GET',
      url: `${BASE_URL}/api/original-faxes`,
    },
    {
      name: 'Get Upload Dates',
      method: 'GET',
      url: `${BASE_URL}/api/original-faxes/dates`,
    },
  ];

  let passed = 0;
  let failed = 0;

  for (const test of tests) {
    try {
      const response = await fetch(test.url, { method: test.method });
      const data = await response.json();
      
      if (response.ok) {
        console.log(`✅ ${test.name}`);
        console.log(`   Status: ${response.status}`);
        console.log(`   Response:`, JSON.stringify(data, null, 2).split('\n').slice(0, 5).join('\n   '));
        if (JSON.stringify(data).split('\n').length > 5) {
          console.log('   ...');
        }
        passed++;
      } else {
        console.log(`❌ ${test.name}`);
        console.log(`   Status: ${response.status}`);
        console.log(`   Error:`, data);
        failed++;
      }
    } catch (error) {
      console.log(`❌ ${test.name}`);
      console.log(`   Error: ${error.message}`);
      failed++;
    }
    console.log('');
  }

  console.log('='.repeat(60));
  console.log(`📊 Results: ${passed} passed, ${failed} failed`);
  console.log('='.repeat(60));
  console.log('');
}

testEndpoints();
