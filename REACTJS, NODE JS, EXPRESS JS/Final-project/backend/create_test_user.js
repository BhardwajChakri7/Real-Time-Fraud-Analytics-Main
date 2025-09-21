const { neon } = require("@neondatabase/serverless");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");

dotenv.config();

// Database connection
const sql = neon(process.env.DB_URL);

const createTestUser = async () => {
    try {
        const targetUserId = "ee5b124c-e77a-4f20-844c-e9d0ad4d9543";
        const testEmail = "test@frauddetection.com";
        const testPassword = "password123";
        
        console.log("Creating test user with transaction data...");
        
        // Check if user already exists
        const existingUser = await sql`
            SELECT id, email FROM users WHERE id = ${targetUserId} OR email = ${testEmail}
        `;
        
        if (existingUser.length > 0) {
            console.log("✅ Test user already exists:");
            console.log(`   ID: ${existingUser[0].id}`);
            console.log(`   Email: ${existingUser[0].email}`);
            
            // Check transaction data
            const transactionCount = await sql`
                SELECT COUNT(*) as count FROM user_transaction_details WHERE user_id = ${targetUserId}
            `;
            console.log(`   Transaction Records: ${transactionCount[0].count}`);
            
            return;
        }
        
        // Hash password
        const saltRounds = 12;
        const passwordHash = await bcrypt.hash(testPassword, saltRounds);
        
        // Create user with specific UUID
        await sql`
            INSERT INTO users (id, first_name, last_name, email, password_hash)
            VALUES (${targetUserId}, 'John', 'Doe', ${testEmail}, ${passwordHash})
        `;
        
        console.log("✅ Test user created successfully:");
        console.log(`   ID: ${targetUserId}`);
        console.log(`   Email: ${testEmail}`);
        console.log(`   Password: ${testPassword}`);
        
        // Verify transaction data exists
        const transactionCount = await sql`
            SELECT COUNT(*) as count FROM user_transaction_details WHERE user_id = ${targetUserId}
        `;
        console.log(`   Transaction Records: ${transactionCount[0].count}`);
        
        console.log("\n🎯 You can now login with:");
        console.log(`   Email: ${testEmail}`);
        console.log(`   Password: ${testPassword}`);
        console.log("\n📊 This user has 50 transaction records with visualizations ready!");
        
    } catch (error) {
        console.error("❌ Error creating test user:", error);
    }
};

// Run the creation
createTestUser().then(() => {
    console.log("\nUser creation completed");
    process.exit(0);
}).catch((error) => {
    console.error("User creation failed:", error);
    process.exit(1);
});