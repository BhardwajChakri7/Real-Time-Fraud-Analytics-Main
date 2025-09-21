const { neon } = require("@neondatabase/serverless");
const dotenv = require("dotenv");

dotenv.config();

// Database connection
const sql = neon(process.env.DB_URL);

const testDashboardData = async () => {
    try {
        const targetUserId = "ee5b124c-e77a-4f20-844c-e9d0ad4d9543";

        console.log("Testing Dashboard API Data for User:", targetUserId);
        console.log("=".repeat(60));

        // Test 1: Get basic metrics
        console.log("\n1. BASIC METRICS:");
        const metrics = await sql`
            SELECT 
                COUNT(*) as total_transactions,
                SUM(CASE WHEN fraud_indicator = 1 THEN 1 ELSE 0 END) as fraudulent_transactions,
                SUM(CASE WHEN fraud_indicator = 0 THEN 1 ELSE 0 END) as legitimate_transactions,
                SUM(amount) as total_amount,
                SUM(CASE WHEN fraud_indicator = 1 THEN amount ELSE 0 END) as fraud_amount
            FROM user_transaction_details 
            WHERE user_id = ${targetUserId}
        `;

        const result = metrics[0];
        const fraudRate = result.total_transactions > 0 ?
            (result.fraudulent_transactions / result.total_transactions * 100) : 0;

        console.log(`   Total Transactions: ${result.total_transactions}`);
        console.log(`   Fraudulent: ${result.fraudulent_transactions}`);
        console.log(`   Legitimate: ${result.legitimate_transactions}`);
        console.log(`   Fraud Rate: ${fraudRate.toFixed(2)}%`);
        console.log(`   Total Amount: $${parseFloat(result.total_amount).toFixed(2)}`);
        console.log(`   Fraud Amount: $${parseFloat(result.fraud_amount).toFixed(2)}`);

        // Test 2: Get trends data
        console.log("\n2. MONTHLY TRENDS:");
        const trends = await sql`
            SELECT 
                DATE_TRUNC('month', timestamp) as month,
                COUNT(*) as total,
                SUM(CASE WHEN fraud_indicator = 1 THEN 1 ELSE 0 END) as fraud,
                SUM(CASE WHEN fraud_indicator = 0 THEN 1 ELSE 0 END) as legitimate
            FROM user_transaction_details 
            WHERE user_id = ${targetUserId}
            GROUP BY DATE_TRUNC('month', timestamp)
            ORDER BY month
        `;

        trends.forEach(row => {
            const monthName = new Date(row.month).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
            console.log(`   ${monthName}: ${row.total} total (${row.fraud} fraud, ${row.legitimate} legitimate)`);
        });

        // Test 3: Get fraud types
        console.log("\n3. FRAUD TYPES DISTRIBUTION:");
        const fraudTypes = await sql`
            SELECT 
                category,
                COUNT(*) as count,
                SUM(amount) as total_amount
            FROM user_transaction_details 
            WHERE user_id = ${targetUserId} AND fraud_indicator = 1
            GROUP BY category
            ORDER BY count DESC
        `;

        if (fraudTypes.length === 0) {
            console.log("   No fraudulent transactions found");
        } else {
            fraudTypes.forEach(row => {
                console.log(`   ${row.category}: ${row.count} transactions, $${parseFloat(row.total_amount).toFixed(2)}`);
            });
        }

        // Test 4: Get category breakdown (all transactions)
        console.log("\n4. ALL CATEGORIES BREAKDOWN:");
        const allCategories = await sql`
            SELECT 
                category,
                COUNT(*) as count,
                SUM(CASE WHEN fraud_indicator = 1 THEN 1 ELSE 0 END) as fraud_count,
                SUM(CASE WHEN suspicious_flag = 1 THEN 1 ELSE 0 END) as suspicious_count,
                AVG(amount) as avg_amount
            FROM user_transaction_details 
            WHERE user_id = ${targetUserId}
            GROUP BY category
            ORDER BY count DESC
        `;

        allCategories.forEach(row => {
            console.log(`   ${row.category}: ${row.count} total (${row.fraud_count} fraud, ${row.suspicious_count} suspicious) - Avg: $${parseFloat(row.avg_amount).toFixed(2)}`);
        });

        // Test 5: Get risk distribution
        console.log("\n5. RISK DISTRIBUTION:");
        const riskDistribution = await sql`
            SELECT 
                CASE 
                    WHEN anomaly_score <= 0.25 THEN 'Low Risk'
                    WHEN anomaly_score <= 0.50 THEN 'Medium Risk'
                    WHEN anomaly_score <= 0.75 THEN 'High Risk'
                    ELSE 'Critical Risk'
                END as risk_level,
                COUNT(*) as count
            FROM user_transaction_details 
            WHERE user_id = ${targetUserId}
            GROUP BY 
                CASE 
                    WHEN anomaly_score <= 0.25 THEN 'Low Risk'
                    WHEN anomaly_score <= 0.50 THEN 'Medium Risk'
                    WHEN anomaly_score <= 0.75 THEN 'High Risk'
                    ELSE 'Critical Risk'
                END
            ORDER BY count DESC
        `;

        const totalTransactions = riskDistribution.reduce((sum, row) => sum + parseInt(row.count), 0);
        riskDistribution.forEach(row => {
            const percentage = totalTransactions > 0 ?
                ((parseInt(row.count) / totalTransactions) * 100).toFixed(1) : 0;
            console.log(`   ${row.risk_level}: ${row.count} transactions (${percentage}%)`);
        });

        // Test 6: Get recent alerts
        console.log("\n6. RECENT ALERTS:");
        const recentAlerts = await sql`
            SELECT 
                transaction_id,
                amount,
                category,
                anomaly_score,
                fraud_indicator,
                suspicious_flag,
                timestamp
            FROM user_transaction_details 
            WHERE user_id = ${targetUserId} 
                AND (fraud_indicator = 1 OR suspicious_flag = 1 OR anomaly_score > 0.7)
            ORDER BY timestamp DESC
            LIMIT 5
        `;

        if (recentAlerts.length === 0) {
            console.log("   No high-risk alerts found");
        } else {
            recentAlerts.forEach(row => {
                const alertType = row.fraud_indicator === 1 ? 'FRAUD' :
                    row.suspicious_flag === 1 ? 'SUSPICIOUS' : 'HIGH RISK';
                console.log(`   ${alertType}: Transaction ${row.transaction_id}, $${parseFloat(row.amount).toFixed(2)}, ${row.category}, Risk: ${parseFloat(row.anomaly_score).toFixed(3)}`);
            });
        }

        console.log("\n" + "=".repeat(60));
        console.log("✅ Dashboard API test completed successfully!");

    } catch (error) {
        console.error("❌ Error testing dashboard data:", error);
    }
};

// Run the test
testDashboardData().then(() => {
    console.log("\nTest completed");
    process.exit(0);
}).catch((error) => {
    console.error("Test failed:", error);
    process.exit(1);
});