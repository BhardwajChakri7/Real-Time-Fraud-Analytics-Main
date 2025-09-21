// Simple verification script for user data segregation
const axios = require('axios');

const verifyUserData = async () => {
    try {
        console.log('🔍 Verifying User Data Segregation');
        console.log('Please provide your login credentials to test:');
        
        // You can replace these with actual user credentials
        const email = 'your-email@example.com'; // Replace with actual email
        const password = 'your-password';        // Replace with actual password
        
        console.log(`\n👤 Testing with user: ${email}`);
        
        // Login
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
        
        // Check records
        const hasRecordsResponse = await axios.get('http://localhost:1729/api/user/has-records', { headers });
        console.log(`📊 User has ${hasRecordsResponse.data.recordCount} records`);
        
        if (hasRecordsResponse.data.hasRecords) {
            // Get analytics
            const analyticsResponse = await axios.get('http://localhost:1729/api/user/analytics', { headers });
            const analytics = analyticsResponse.data;
            
            console.log(`\n📈 Analytics for User ${analytics.userId}:`);
            console.log(`- Total Transactions: ${analytics.metrics.totalTransactions}`);
            console.log(`- Fraud Detected: ${analytics.metrics.fraudulentTransactions}`);
            console.log(`- Fraud Rate: ${analytics.metrics.fraudRate}%`);
            
            if (analytics.fraudByCategory.length > 0) {
                console.log('\n📊 Categories:');
                analytics.fraudByCategory.forEach(cat => {
                    console.log(`  - ${cat.category}: ${cat.totalCount} transactions`);
                });
            }
            
            // Get debug data
            const debugResponse = await axios.get('http://localhost:1729/api/debug/user-data', { headers });
            console.log(`\n🔍 Debug Info:`);
            console.log(`- User ID in debug: ${debugResponse.data.userId}`);
            console.log(`- Total records in debug: ${debugResponse.data.totalRecords}`);
            
            if (debugResponse.data.sampleRecords.length > 0) {
                console.log('\n📝 Sample Records:');
                debugResponse.data.sampleRecords.slice(0, 3).forEach((record, index) => {
                    console.log(`  ${index + 1}. Transaction ID: ${record.transaction_id}, Amount: $${record.amount}, Category: ${record.category}`);
                });
            }
            
        } else {
            console.log('📭 No records found for this user');
        }
        
        console.log('\n✅ Verification complete!');
        
    } catch (error) {
        console.error('❌ Verification failed:', error.response?.data || error.message);
        console.log('\n💡 Make sure:');
        console.log('1. Backend server is running on port 1729');
        console.log('2. You have valid login credentials');
        console.log('3. You have uploaded some data');
    }
};

// Instructions
console.log('📋 INSTRUCTIONS:');
console.log('1. Edit this file and replace the email/password with your actual credentials');
console.log('2. Make sure your backend server is running');
console.log('3. Run: node verify_user_data.js');
console.log('');

// Uncomment the line below and add your credentials to run the test
// verifyUserData();