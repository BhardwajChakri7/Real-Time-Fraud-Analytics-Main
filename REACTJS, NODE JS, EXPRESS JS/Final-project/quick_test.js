// Quick test to check if analytics are working
const axios = require('axios');

// Replace with your actual credentials
const TEST_EMAIL = 'your-email@example.com';
const TEST_PASSWORD = 'your-password';

const quickTest = async () => {
    try {
        console.log('🚀 Quick Analytics Test');
        
        // Login
        const loginRes = await axios.post('http://localhost:1729/api/auth/login', {
            email: TEST_EMAIL,
            password: TEST_PASSWORD
        });
        
        const token = loginRes.data.token;
        const headers = { 'Authorization': `Bearer ${token}` };
        
        // Check records
        const recordsRes = await axios.get('http://localhost:1729/api/user/has-records', { headers });
        console.log('📊 Records:', recordsRes.data);
        
        if (recordsRes.data.hasRecords) {
            // Get analytics
            const analyticsRes = await axios.get('http://localhost:1729/api/user/analytics', { headers });
            console.log('📈 Analytics working:', {
                totalTransactions: analyticsRes.data.metrics.totalTransactions,
                fraudDetected: analyticsRes.data.metrics.fraudulentTransactions,
                fraudRate: analyticsRes.data.metrics.fraudRate
            });
            console.log('✅ Analytics are working correctly!');
        } else {
            console.log('❌ No data found. Upload some data first.');
        }
        
    } catch (error) {
        console.error('❌ Error:', error.response?.data?.message || error.message);
        console.log('\n💡 To fix:');
        console.log('1. Update TEST_EMAIL and TEST_PASSWORD in this file');
        console.log('2. Make sure backend is running: npm start');
        console.log('3. Make sure you have uploaded data');
    }
};

if (TEST_EMAIL === 'your-email@example.com') {
    console.log('❌ Please update TEST_EMAIL and TEST_PASSWORD in this file first');
} else {
    quickTest();
}