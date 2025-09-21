const { neon } = require("@neondatabase/serverless");
const dotenv = require("dotenv");

dotenv.config();

// Database connection
const sql = neon(process.env.DB_URL);

const verifyImport = async () => {
    try {
        const targetUserId = "ee5b124c-e77a-4f20-844c-e9d0ad4d9543";
        
        // Get total count
        const totalCount = await sql`
            SELECT COUNT(*) as count 
            FROM user_transaction_details 
            WHERE user_id = ${targetUserId}
        `;
        
        console.log(`Total records for user ${targetUserId}: ${totalCount[0].count}`);
        
        // Get sample records
        const sampleRecords = await sql`
            SELECT 
                transaction_id, customer_id, merchant_id, amount, 
                category, fraud_indicator, suspicious_flag, timestamp
            FROM user_transaction_details 
            WHERE user_id = ${targetUserId}
            ORDER BY transaction_id
            LIMIT 5
        `;
        
        console.log("\nSample records:");
        sampleRecords.forEach(record => {
            console.log(`Transaction ${record.transaction_id}: Customer ${record.customer_id}, Amount $${record.amount}, Category: ${record.category}, Fraud: ${record.fraud_indicator}, Suspicious: ${record.suspicious_flag}`);
        });
        
        // Get category breakdown
        const categoryBreakdown = await sql`
            SELECT 
                category, 
                COUNT(*) as count,
                SUM(CASE WHEN fraud_indicator = 1 THEN 1 ELSE 0 END) as fraud_count,
                SUM(CASE WHEN suspicious_flag = 1 THEN 1 ELSE 0 END) as suspicious_count
            FROM user_transaction_details 
            WHERE user_id = ${targetUserId}
            GROUP BY category
            ORDER BY count DESC
        `;
        
        console.log("\nCategory breakdown:");
        categoryBreakdown.forEach(cat => {
            console.log(`${cat.category}: ${cat.count} transactions (${cat.fraud_count} fraud, ${cat.suspicious_count} suspicious)`);
        });

    } catch (error) {
        console.error("Error verifying import:", error);
    }
};

// Run the verification
verifyImport().then(() => {
    console.log("\nVerification completed");
    process.exit(0);
}).catch((error) => {
    console.error("Verification failed:", error);
    process.exit(1);
});