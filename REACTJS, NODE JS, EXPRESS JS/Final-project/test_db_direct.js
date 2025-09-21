// Direct database test
const { neon } = require('@neondatabase/serverless');
require('dotenv').config({ path: './backend/.env' });

const sql = neon(process.env.DB_URL);

const testDatabase = async () => {
    try {
        console.log('🔗 Testing database connection...');
        
        // Test connection
        const testResult = await sql`SELECT NOW() as current_time`;
        console.log('✅ Database connected:', testResult[0].current_time);
        
        // Check table exists
        const tableExists = await sql`
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_name = 'user_transaction_details'
            )
        `;
        console.log('📋 Table exists:', tableExists[0].exists);
        
        // Check table structure
        const tableStructure = await sql`
            SELECT column_name, data_type, is_nullable 
            FROM information_schema.columns 
            WHERE table_name = 'user_transaction_details'
            ORDER BY ordinal_position
        `;
        console.log('🏗️ Table structure:', tableStructure);
        
        // Count total records
        const totalCount = await sql`SELECT COUNT(*) as count FROM user_transaction_details`;
        console.log('📊 Total records in table:', totalCount[0].count);
        
        // Get sample records
        const sampleRecords = await sql`
            SELECT user_id, transaction_id, amount, category, created_at 
            FROM user_transaction_details 
            ORDER BY created_at DESC 
            LIMIT 5
        `;
        console.log('📝 Sample records:', sampleRecords);
        
        // Test insertion with a dummy record
        const testUserId = 'test-user-id';
        console.log('🧪 Testing insertion...');
        
        const insertResult = await sql`
            INSERT INTO user_transaction_details (
                transaction_id, customer_id, merchant_id, amount, timestamp,
                category, anomaly_score, fraud_indicator, suspicious_flag,
                customer_name, age, address, account_balance, last_login,
                merchant_name, location, user_id
            ) VALUES (
                ${Date.now()}, 9999, 9999, 100.00, ${new Date()},
                'Test', 0.5, 0, 0,
                'Test Customer', 30, 'Test Address', 1000.00, ${new Date()},
                'Test Merchant', 'Test Location', ${testUserId}
            )
            RETURNING id
        `;
        
        console.log('✅ Test insertion successful, ID:', insertResult[0].id);
        
        // Clean up test record
        await sql`DELETE FROM user_transaction_details WHERE user_id = ${testUserId}`;
        console.log('🧹 Test record cleaned up');
        
    } catch (error) {
        console.error('❌ Database test failed:', error);
    }
};

testDatabase();