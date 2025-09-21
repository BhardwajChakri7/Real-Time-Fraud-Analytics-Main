// Test script to verify user-specific data segregation
const axios = require('axios');

const BASE_URL = 'http://localhost:1729';

// Test data for different users
const testUsers = [
    { email: 'user1@test.com', password: 'password123', firstName: 'User', lastName: 'One' },
    { email: 'user2@test.com', password: 'password123', firstName: 'User', lastName: 'Two' }
];

const sampleDataUser1 = [
    {
        TransactionID: 1001,
        CustomerID: 1001,
        MerchantID: 2001,
        Amount: 100.50,
        Category: 'User1_Category',
        AnomalyScore: 0.3,
        Age: 30,
        AccountBalance: 1000.00,
        Timestamp: '2023-12-01 12:00:00',
        Name: 'User1 Customer',
        Address: 'User1 Address',
        MerchantName: 'User1 Merchant',
        Location: 'User1 Location'
    }
];

const sampleDataUser2 = [
    {
        TransactionID: 2001,
        CustomerID: 2001,
        MerchantID: 3001,
        Amount: 200.75,
        Category: 'User2_Category',
        AnomalyScore: 0.8,
        Age: 25,
        AccountBalance: 2000.00,
        Timestamp: '2023-12-01 13:00:00',
        Name: 'User2 Customer',
        Address: 'User2 Address',
        MerchantName: 'User2 Merchant',
        Location: 'User2 Location'
    }
];

const testUserSegregation = async () => {
    try {
        console.log('🧪 Starting User Data Segregation Test');
        console.log('=' .repeat(50));
        
        const tokens = {};
        
        // Step 1: Register/Login both users
        for (let i = 0; i < testUsers.length; i++) {
            const user = testUsers[i];
            console.log(`\n👤 Testing User ${i + 1}: ${user.email}`);
            
            try {
                // Try to register (might fail if user exists)
                await axios.post(`${BASE_URL}/api/auth/register`, user);
                console.log(`✅ User ${i + 1} registered successfully`);
            } catch (regError) {
                console.log(`ℹ️ User ${i + 1} already exists, proceeding to login`);
            }
            
            // Login
            const loginResponse = await axios.post(`${BASE_URL}/api/auth/login`, {
                email: user.email,
                password: user.password
            });
            
            tokens[`user${i + 1}`] = loginResponse.data.token;
            console.log(`✅ User ${i + 1} logged in successfully`);
        }
        
        // Step 2: Clear existing data for both users
        console.log('\n🧹 Clearing existing data...');
        for (let i = 1; i <= 2; i++) {
            try {
                await axios.delete(`${BASE_URL}/api/user/clear-data`, {
                    headers: { 'Authorization': `Bearer ${tokens[`user${i}`]}` }
                });
                console.log(`✅ User ${i} data cleared`);
            } catch (error) {
                console.log(`ℹ️ User ${i} had no data to clear`);
            }
        }
        
        // Step 3: Upload data for User 1
        console.log('\n📤 Uploading data for User 1...');
        const upload1Response = await axios.post(`${BASE_URL}/api/ml/upload-dataset`, {
            dataset: sampleDataUser1
        }, {
            headers: { 
                'Authorization': `Bearer ${tokens.user1}`,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('✅ User 1 upload response:', {
            userId: upload1Response.data.userId,
            processedRecords: upload1Response.data.summary.processedRecords,
            totalRecordsNow: upload1Response.data.summary.totalRecordsNow
        });
        
        // Step 4: Upload data for User 2
        console.log('\n📤 Uploading data for User 2...');
        const upload2Response = await axios.post(`${BASE_URL}/api/ml/upload-dataset`, {
            dataset: sampleDataUser2
        }, {
            headers: { 
                'Authorization': `Bearer ${tokens.user2}`,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('✅ User 2 upload response:', {
            userId: upload2Response.data.userId,
            processedRecords: upload2Response.data.summary.processedRecords,
            totalRecordsNow: upload2Response.data.summary.totalRecordsNow
        });
        
        // Step 5: Check records for both users
        console.log('\n🔍 Checking records for both users...');
        
        const user1Records = await axios.get(`${BASE_URL}/api/user/has-records`, {
            headers: { 'Authorization': `Bearer ${tokens.user1}` }
        });
        
        const user2Records = await axios.get(`${BASE_URL}/api/user/has-records`, {
            headers: { 'Authorization': `Bearer ${tokens.user2}` }
        });
        
        console.log('📊 User 1 records:', {
            userId: user1Records.data.userId,
            hasRecords: user1Records.data.hasRecords,
            recordCount: user1Records.data.recordCount
        });
        
        console.log('📊 User 2 records:', {
            userId: user2Records.data.userId,
            hasRecords: user2Records.data.hasRecords,
            recordCount: user2Records.data.recordCount
        });
        
        // Step 6: Get analytics for both users
        console.log('\n📈 Getting analytics for both users...');
        
        const user1Analytics = await axios.get(`${BASE_URL}/api/user/analytics`, {
            headers: { 'Authorization': `Bearer ${tokens.user1}` }
        });
        
        const user2Analytics = await axios.get(`${BASE_URL}/api/user/analytics`, {
            headers: { 'Authorization': `Bearer ${tokens.user2}` }
        });
        
        console.log('📊 User 1 analytics:', {
            userId: user1Analytics.data.userId,
            totalTransactions: user1Analytics.data.metrics.totalTransactions,
            categories: user1Analytics.data.fraudByCategory.map(c => c.category)
        });
        
        console.log('📊 User 2 analytics:', {
            userId: user2Analytics.data.userId,
            totalTransactions: user2Analytics.data.metrics.totalTransactions,
            categories: user2Analytics.data.fraudByCategory.map(c => c.category)
        });
        
        // Step 7: Verify data segregation
        console.log('\n✅ VERIFICATION RESULTS:');
        console.log('=' .repeat(50));
        
        const user1HasUser1Data = user1Analytics.data.fraudByCategory.some(c => c.category === 'User1_Category');
        const user1HasUser2Data = user1Analytics.data.fraudByCategory.some(c => c.category === 'User2_Category');
        const user2HasUser1Data = user2Analytics.data.fraudByCategory.some(c => c.category === 'User1_Category');
        const user2HasUser2Data = user2Analytics.data.fraudByCategory.some(c => c.category === 'User2_Category');
        
        console.log(`✅ User 1 has User 1 data: ${user1HasUser1Data}`);
        console.log(`❌ User 1 has User 2 data: ${user1HasUser2Data} (should be false)`);
        console.log(`❌ User 2 has User 1 data: ${user2HasUser1Data} (should be false)`);
        console.log(`✅ User 2 has User 2 data: ${user2HasUser2Data}`);
        
        const segregationWorking = user1HasUser1Data && !user1HasUser2Data && !user2HasUser1Data && user2HasUser2Data;
        
        if (segregationWorking) {
            console.log('\n🎉 SUCCESS: User data segregation is working correctly!');
        } else {
            console.log('\n❌ FAILURE: User data segregation is NOT working correctly!');
        }
        
        console.log('\n📋 Test Summary:');
        console.log(`- User 1 record count: ${user1Records.data.recordCount}`);
        console.log(`- User 2 record count: ${user2Records.data.recordCount}`);
        console.log(`- Data segregation: ${segregationWorking ? 'WORKING' : 'BROKEN'}`);
        
    } catch (error) {
        console.error('❌ Test failed:', error.response?.data || error.message);
    }
};

// Run the test
testUserSegregation();