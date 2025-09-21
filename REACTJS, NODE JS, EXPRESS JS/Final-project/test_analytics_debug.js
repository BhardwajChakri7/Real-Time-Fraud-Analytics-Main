// Debug script to test analytics functionality
const axios = require('axios');

const testAnalytics = async () => {
    try {
        console.log('🔍 Testing Analytics Functionality');
        console.log('=' .repeat(50));
        
        // You need to replace these with actual user credentials
        const email = 'test@example.com'; // Replace with actual email
        const password = 'password123';   // Replace with actual password
        
        console.log(`👤 Testing with user: ${email}`);
        
        // Step 1: Login
        const loginResponse = await axios.post('http://localhost:1729/api/auth/login', {
            email: email,
            password: password
        });
        
        const token = loginResponse.data.token;
        const userId = loginResponse.data.user.id;
        console.log(`✅ Login successful for user ID: ${userId}`);
        
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
        
        // Step 2: Check if user has records
        console.log('\n🔍 Checking user records...');
        const hasRecordsResponse = await axios.get('http://localhost:1729/api/user/has-records', { headers });
        console.log('📊 Has records response:', hasRecordsResponse.data);
        
        if (!hasRecordsResponse.data.hasRecords) {
            console.log('❌ User has no records. Please upload some data first.');
            return;
        }
        
        // Step 3: Get debug data
        console.log('\n🔍 Getting debug data...');
        const debugResponse = await axios.get('http://localhost:1729/api/debug/user-data', { headers });
        console.log('🔍 Debug data:', {
            userId: debugResponse.data.userId,
            totalRecords: debugResponse.data.totalRecords,
            analyticsTest: debugResponse.data.analyticsTest,
            sampleRecordCount: debugResponse.data.sampleRecords.length
        });
        
        // Step 4: Test analytics endpoint
        console.log('\n📊 Testing analytics endpoint...');
        const analyticsResponse = await axios.get('http://localhost:1729/api/user/analytics', { headers });
        const analytics = analyticsResponse.data;
        
        console.log('📊 Analytics Response Structure:');
        console.log('- userId:', analytics.userId);
        console.log('- metrics:', analytics.metrics ? 'Present' : 'Missing');
        console.log('- fraudByCategory:', analytics.fraudByCategory ? `${analytics.fraudByCategory.length} categories` : 'Missing');
        console.log('- monthlyTrends:', analytics.monthlyTrends ? `${analytics.monthlyTrends.length} months` : 'Missing');
        console.log('- riskDistribution:', analytics.riskDistribution ? `${analytics.riskDistribution.length} risk levels` : 'Missing');
        
        if (analytics.metrics) {
            console.log('\n📈 Metrics Details:');
            console.log('- Total Transactions:', analytics.metrics.totalTransactions);
            console.log('- Fraudulent Transactions:', analytics.metrics.fraudulentTransactions);
            console.log('- Legitimate Transactions:', analytics.metrics.legitimateTransactions);
            console.log('- Fraud Rate:', analytics.metrics.fraudRate + '%');
        } else {
            console.log('❌ Metrics object is missing from analytics response');
        }
        
        // Step 5: Test specific data points
        if (analytics.fraudByCategory && analytics.fraudByCategory.length > 0) {
            console.log('\n📊 Categories:');
            analytics.fraudByCategory.forEach(cat => {
                console.log(`  - ${cat.category}: ${cat.totalCount} total, ${cat.fraudCount} fraud`);
            });
        } else {
            console.log('❌ No fraud by category data found');
        }
        
        console.log('\n✅ Analytics test completed!');
        
    } catch (error) {
        console.error('❌ Test failed:', error.response?.data || error.message);
        
        if (error.response?.status === 401) {
            console.log('\n💡 Authentication failed. Please check:');
            console.log('1. Update the email/password in this script');
            console.log('2. Make sure the user exists in the system');
        } else if (error.response?.status === 500) {
            console.log('\n💡 Server error. Please check:');
            console.log('1. Backend server is running');
            console.log('2. Database connection is working');
            console.log('3. Check server logs for detailed error');
        }
    }
};

// Instructions
console.log('📋 INSTRUCTIONS:');
console.log('1. Edit this file and replace the email/password with your actual credentials');
console.log('2. Make sure your backend server is running on port 1729');
console.log('3. Make sure you have uploaded some data for the test user');
console.log('4. Run: node test_analytics_debug.js');
console.log('');

// Uncomment the line below and add your credentials to run the test
// testAnalytics();