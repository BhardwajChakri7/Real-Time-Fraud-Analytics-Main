// Test script to verify upload functionality
const axios = require('axios');

const testUpload = async () => {
    try {
        // First, login to get a token (replace with actual credentials)
        const loginResponse = await axios.post('http://localhost:1729/api/auth/login', {
            email: 'test@example.com', // Replace with actual email
            password: 'password123'     // Replace with actual password
        });

        const token = loginResponse.data.token;
        console.log('✅ Login successful, token received');

        // Check current records
        const hasRecordsResponse = await axios.get('http://localhost:1729/api/user/has-records', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        console.log('📊 Current records:', hasRecordsResponse.data);

        // Test upload with sample data
        const sampleData = [
            {
                TransactionID: 9999,
                CustomerID: 9999,
                MerchantID: 9999,
                Amount: 100.50,
                Category: 'Test',
                AnomalyScore: 0.5,
                Age: 30,
                AccountBalance: 1000.00,
                Timestamp: '2023-12-01 12:00:00',
                Name: 'Test Customer',
                Address: 'Test Address',
                MerchantName: 'Test Merchant',
                Location: 'Test Location'
            }
        ];

        console.log('📤 Uploading test data...');
        const uploadResponse = await axios.post('http://localhost:1729/api/ml/upload-dataset', {
            dataset: sampleData
        }, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('✅ Upload response:', uploadResponse.data);

        // Check records after upload
        const hasRecordsAfter = await axios.get('http://localhost:1729/api/user/has-records', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        console.log('📊 Records after upload:', hasRecordsAfter.data);

        // Get debug data
        const debugResponse = await axios.get('http://localhost:1729/api/debug/user-data', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        console.log('🔍 Debug data:', debugResponse.data);

    } catch (error) {
        console.error('❌ Test failed:', error.response?.data || error.message);
    }
};

// Run the test
testUpload();