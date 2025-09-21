const express = require("express");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const validator = require("validator");
const { v4: uuidv4 } = require("uuid");
const { neon } = require("@neondatabase/serverless");
const fs = require("fs");
const csv = require("csv-parser");
const axios = require("axios");
const nodemailer = require("nodemailer");

dotenv.config({ path: '.env' });
const app = express();

// Database connection validation
if (!process.env.DB_URL) {
    console.error("❌ DB_URL environment variable is not set!");
    process.exit(1);
}

const sql = neon(process.env.DB_URL);

// Middleware
app.use(express.json({ limit: '50mb' })); // Increase payload limit for dataset uploads
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors({
    origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:1729"],
    credentials: true
}));

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || "your-super-secret-jwt-key-change-this-in-production";

// Email configuration
const EMAIL_CONFIG = {
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
};

// Create email transporter
const emailTransporter = nodemailer.createTransporter(EMAIL_CONFIG);

// Email sending function
const sendTransactionReport = async (userEmail, userName, reportData) => {
    try {
        const { totalRecords, processedRecords, fraudDetected, fraudRate, categories } = reportData;
        
        const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; }
                .content { padding: 20px; }
                .metrics { display: flex; justify-content: space-around; margin: 20px 0; }
                .metric-card { background: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center; min-width: 120px; }
                .metric-number { font-size: 24px; font-weight: bold; color: #667eea; }
                .metric-label { font-size: 14px; color: #666; }
                .fraud-high { color: #dc3545; }
                .fraud-low { color: #28a745; }
                .categories { margin: 20px 0; }
                .category-item { padding: 8px; border-left: 4px solid #667eea; margin: 5px 0; background: #f8f9fa; }
                .footer { background: #f8f9fa; padding: 15px; text-align: center; font-size: 12px; color: #666; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>🛡️ Fraud Detection Report</h1>
                <p>Transaction Analysis Summary</p>
            </div>
            
            <div class="content">
                <h2>Hello ${userName},</h2>
                <p>Your transaction dataset has been successfully processed. Here's your fraud detection analysis:</p>
                
                <div class="metrics">
                    <div class="metric-card">
                        <div class="metric-number">${totalRecords}</div>
                        <div class="metric-label">Total Records</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-number">${processedRecords}</div>
                        <div class="metric-label">Processed</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-number fraud-${fraudRate > 5 ? 'high' : 'low'}">${fraudDetected}</div>
                        <div class="metric-label">Fraud Detected</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-number fraud-${fraudRate > 5 ? 'high' : 'low'}">${fraudRate}%</div>
                        <div class="metric-label">Fraud Rate</div>
                    </div>
                </div>
                
                <h3>📊 Analysis Summary</h3>
                <ul>
                    <li><strong>Processing Status:</strong> ${processedRecords === totalRecords ? '✅ Complete' : '⚠️ Partial'}</li>
                    <li><strong>Risk Level:</strong> ${fraudRate > 10 ? '🔴 High Risk' : fraudRate > 5 ? '🟡 Medium Risk' : '🟢 Low Risk'}</li>
                    <li><strong>Data Quality:</strong> ${((processedRecords / totalRecords) * 100).toFixed(1)}% successfully processed</li>
                </ul>
                
                ${categories && categories.length > 0 ? `
                <h3>📈 Top Categories</h3>
                <div class="categories">
                    ${categories.slice(0, 5).map(cat => `
                        <div class="category-item">
                            <strong>${cat.category}</strong>: ${cat.totalCount} transactions (${cat.fraudCount} fraud cases)
                        </div>
                    `).join('')}
                </div>
                ` : ''}
                
                <h3>🔍 Next Steps</h3>
                <ul>
                    <li>Review flagged transactions in your dashboard</li>
                    <li>Investigate high-risk categories</li>
                    <li>Consider implementing additional security measures for fraud-prone areas</li>
                    <li>Upload additional data to improve detection accuracy</li>
                </ul>
                
                <p>You can view detailed analytics and charts in your dashboard at any time.</p>
                
                <p>Best regards,<br>
                <strong>Fraud Detection System Team</strong></p>
            </div>
            
            <div class="footer">
                <p>This is an automated report generated by the Fraud Detection System.</p>
                <p>If you have any questions, please contact our support team.</p>
            </div>
        </body>
        </html>
        `;
        
        const mailOptions = {
            from: process.env.EMAIL_FROM || 'Fraud Detection System <noreply@frauddetection.com>',
            to: userEmail,
            subject: `🛡️ Fraud Detection Report - ${fraudDetected} fraud cases detected (${fraudRate}% rate)`,
            html: htmlContent,
            text: `
Fraud Detection Report

Hello ${userName},

Your transaction dataset has been successfully processed:

📊 Summary:
- Total Records: ${totalRecords}
- Processed: ${processedRecords}
- Fraud Detected: ${fraudDetected}
- Fraud Rate: ${fraudRate}%

Risk Level: ${fraudRate > 10 ? 'High Risk' : fraudRate > 5 ? 'Medium Risk' : 'Low Risk'}

You can view detailed analytics in your dashboard.

Best regards,
Fraud Detection System Team
            `
        };
        
        const info = await emailTransporter.sendMail(mailOptions);
        console.log('✅ Email sent successfully:', info.messageId);
        return { success: true, messageId: info.messageId };
        
    } catch (error) {
        console.error('❌ Error sending email:', error);
        return { success: false, error: error.message };
    }
};

// Initialize database tables
const initializeDatabase = async () => {
    try {
        // Create users table
        await sql`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        first_name VARCHAR(50) NOT NULL,
        last_name VARCHAR(50) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        is_active BOOLEAN DEFAULT true,
        last_login TIMESTAMP,
        login_attempts INTEGER DEFAULT 0,
        locked_until TIMESTAMP
      )
    `;

        // Create user_transaction_details table for fraud dataset
        await sql`
      CREATE TABLE IF NOT EXISTS user_transaction_details (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        transaction_id INTEGER NOT NULL,
        customer_id INTEGER NOT NULL,
        merchant_id INTEGER NOT NULL,
        amount DECIMAL(15,2) NOT NULL,
        timestamp TIMESTAMP NOT NULL,
        category VARCHAR(50) NOT NULL,
        anomaly_score DECIMAL(10,8) NOT NULL,
        fraud_indicator INTEGER NOT NULL,
        suspicious_flag INTEGER NOT NULL,
        customer_name VARCHAR(100) NOT NULL,
        age INTEGER NOT NULL,
        address VARCHAR(200) NOT NULL,
        account_balance DECIMAL(15,2) NOT NULL,
        last_login DATE NOT NULL,
        merchant_name VARCHAR(100) NOT NULL,
        location VARCHAR(100) NOT NULL,
        user_id UUID REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

        // Create indexes for users table
        await sql`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at)`;

        // Create indexes for user_transaction_details table
        await sql`CREATE INDEX IF NOT EXISTS idx_transaction_user_id ON user_transaction_details(user_id)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_transaction_customer_id ON user_transaction_details(customer_id)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_transaction_timestamp ON user_transaction_details(timestamp)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_transaction_fraud_indicator ON user_transaction_details(fraud_indicator)`;
        await sql`CREATE INDEX IF NOT EXISTS idx_transaction_category ON user_transaction_details(category)`;



        console.log("Database tables initialized successfully");
    } catch (error) {
        console.error("Error initializing database:", error);
    }
};

// Utility functions
const hashPassword = async (password) => {
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
};

const comparePassword = async (password, hash) => {
    return await bcrypt.compare(password, hash);
};

const generateToken = (userId, email) => {
    return jwt.sign(
        { userId, email },
        JWT_SECRET,
        { expiresIn: "24h" }
    );
};

const verifyToken = (token) => {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (error) {
        return null;
    }
};

// Middleware to authenticate JWT token
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({ message: "Access token required" });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
        return res.status(403).json({ message: "Invalid or expired token" });
    }

    try {
        const user = await sql`
      SELECT id, first_name, last_name, email, is_active 
      FROM users 
      WHERE id = ${decoded.userId} AND is_active = true
    `;

        if (user.length === 0) {
            return res.status(403).json({ message: "User not found or inactive" });
        }

        req.user = user[0];
        next();
    } catch (error) {
        console.error("Authentication error:", error);
        return res.status(500).json({ message: "Authentication failed" });
    }
};

// Routes

// Health check
app.get("/", (req, res) => {
    res.json({
        message: "Fraud Detection API is running",
        timestamp: new Date().toISOString(),
        status: "healthy"
    });
});

// Test database connection
app.get("/api/test-db", async (req, res) => {
    try {
        const result = await sql`SELECT NOW() as current_time`;
        
        // Test users table
        const userCount = await sql`SELECT COUNT(*) as count FROM users`;
        const transactionCount = await sql`SELECT COUNT(*) as count FROM user_transaction_details`;
        
        res.json({
            message: "Database connection successful",
            timestamp: result[0].current_time,
            userCount: parseInt(userCount[0].count),
            transactionCount: parseInt(transactionCount[0].count)
        });
    } catch (error) {
        console.error("Database test error:", error);
        res.status(500).json({
            message: "Database connection failed",
            error: error.message
        });
    }
});

// Register new user
app.post("/api/auth/register", async (req, res) => {
    try {
        const { firstName, lastName, email, password } = req.body;

        // Validation
        if (!firstName || !lastName || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters long"
            });
        }

        // Check if user already exists
        const existingUser = await sql`
      SELECT id FROM users WHERE email = ${email.toLowerCase()}
    `;

        if (existingUser.length > 0) {
            return res.status(409).json({
                message: "User with this email already exists"
            });
        }

        // Hash password
        const passwordHash = await hashPassword(password);

        // Create user with UUID
        const userId = uuidv4();
        const newUser = await sql`
      INSERT INTO users (id, first_name, last_name, email, password_hash)
      VALUES (${userId}, ${firstName.trim()}, ${lastName.trim()}, ${email.toLowerCase()}, ${passwordHash})
      RETURNING id, first_name, last_name, email, created_at
    `;

        // Generate JWT token
        const token = generateToken(newUser[0].id, newUser[0].email);

        console.log(`✅ New user registered: ${email}`);

        res.status(201).json({
            message: "User registered successfully",
            user: {
                id: newUser[0].id,
                firstName: newUser[0].first_name,
                lastName: newUser[0].last_name,
                email: newUser[0].email,
                createdAt: newUser[0].created_at
            },
            token
        });

    } catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({
            message: "Internal server error during registration"
        });
    }
});

// Login user
app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address"
            });
        }

        // Find user
        const user = await sql`
      SELECT id, first_name, last_name, email, password_hash, is_active, 
             login_attempts, locked_until
      FROM users 
      WHERE email = ${email.toLowerCase()}
    `;

        if (user.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const userData = user[0];

        // Check if user is active
        if (!userData.is_active) {
            return res.status(401).json({
                message: "Account is deactivated. Please contact support."
            });
        }

        // Check if account is locked
        if (userData.locked_until && new Date() < new Date(userData.locked_until)) {
            return res.status(423).json({
                message: "Account is temporarily locked due to multiple failed login attempts. Please try again later."
            });
        }

        // Verify password
        const isPasswordValid = await comparePassword(password, userData.password_hash);

        if (!isPasswordValid) {
            // Increment login attempts
            const newAttempts = (userData.login_attempts || 0) + 1;
            const lockUntil = newAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;

            await sql`
        UPDATE users 
        SET login_attempts = ${newAttempts}, 
            locked_until = ${lockUntil}
        WHERE id = ${userData.id}
      `;

            return res.status(401).json({
                message: "Invalid email or password",
                attemptsRemaining: Math.max(0, 5 - newAttempts)
            });
        }

        // Reset login attempts and update last login
        await sql`
      UPDATE users 
      SET login_attempts = 0, 
          locked_until = NULL, 
          last_login = CURRENT_TIMESTAMP
      WHERE id = ${userData.id}
    `;

        // Generate JWT token
        const token = generateToken(userData.id, userData.email);

        console.log(`✅ User logged in: ${email}`);

        res.json({
            message: "Login successful",
            user: {
                id: userData.id,
                firstName: userData.first_name,
                lastName: userData.last_name,
                email: userData.email
            },
            token
        });

    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({
            message: "Internal server error during login"
        });
    }
});

// Get user profile (protected route)
app.get("/api/auth/profile", authenticateToken, (req, res) => {
    res.json({
        user: {
            id: req.user.id,
            firstName: req.user.first_name,
            lastName: req.user.last_name,
            email: req.user.email
        }
    });
});

// Get all users (protected route)
app.get("/api/users", authenticateToken, async (req, res) => {
    try {
        const users = await sql`
      SELECT id, first_name, last_name, email, created_at, last_login, is_active
      FROM users 
      ORDER BY created_at DESC
    `;



        res.json({
            users: users.map(user => ({
                id: user.id,
                firstName: user.first_name,
                lastName: user.last_name,
                email: user.email,
                createdAt: user.created_at,
                lastLogin: user.last_login,
                isActive: user.is_active
            }))
        });

    } catch (error) {
        console.error("Get users error:", error);
        res.status(500).json({
            message: "Internal server error while fetching users"
        });
    }
});

// Debug endpoint to check users table
app.get("/api/debug/users", async (req, res) => {
    try {
        const users = await sql`SELECT COUNT(*) as count FROM users`;
        const allUsers = await sql`SELECT id, email, is_active FROM users LIMIT 5`;
        
        res.json({
            totalUsers: parseInt(users[0].count),
            sampleUsers: allUsers,
            message: "Users table debug info"
        });
    } catch (error) {
        console.error("Debug users error:", error);
        res.status(500).json({
            message: "Error accessing users table",
            error: error.message
        });
    }
});

// Logout (optional - mainly for client-side token removal)
app.post("/api/auth/logout", authenticateToken, (req, res) => {
    console.log(`User logged out: ${req.user.email}`);
    res.json({ message: "Logout successful" });
});

// CSV Import functionality
const importCSVData = async () => {
    try {
        const csvFilePath = '../large_balanced_dataset_70_30.csv';
        
        // Check if data already exists
        const existingData = await sql`SELECT COUNT(*) as count FROM user_transaction_details`;
        if (existingData[0].count > 0) {
            console.log("Transaction data already imported");
            return;
        }

        console.log("Starting CSV import...");
        const transactions = [];

        return new Promise((resolve, reject) => {
            fs.createReadStream(csvFilePath)
                .pipe(csv())
                .on('data', (row) => {
                    transactions.push({
                        transaction_id: parseInt(row.TransactionID),
                        customer_id: parseInt(row.CustomerID),
                        merchant_id: parseInt(row.MerchantID),
                        amount: parseFloat(row.Amount),
                        timestamp: new Date(row.Timestamp),
                        category: row.Category,
                        anomaly_score: parseFloat(row.AnomalyScore),
                        fraud_indicator: parseInt(row.FraudIndicator),
                        suspicious_flag: parseInt(row.SuspiciousFlag),
                        customer_name: row.Name,
                        age: parseInt(row.Age),
                        address: row.Address,
                        account_balance: parseFloat(row.AccountBalance),
                        last_login: new Date(row.LastLogin),
                        merchant_name: row.MerchantName,
                        location: row.Location
                    });
                })
                .on('end', async () => {
                    try {
                        console.log(`Importing ${transactions.length} transactions...`);
                        
                        // Insert in batches to avoid memory issues
                        const batchSize = 1000;
                        for (let i = 0; i < transactions.length; i += batchSize) {
                            const batch = transactions.slice(i, i + batchSize);
                            
                            for (const transaction of batch) {
                                await sql`
                                    INSERT INTO user_transaction_details (
                                        transaction_id, customer_id, merchant_id, amount, timestamp,
                                        category, anomaly_score, fraud_indicator, suspicious_flag,
                                        customer_name, age, address, account_balance, last_login,
                                        merchant_name, location
                                    ) VALUES (
                                        ${transaction.transaction_id}, ${transaction.customer_id}, 
                                        ${transaction.merchant_id}, ${transaction.amount}, ${transaction.timestamp},
                                        ${transaction.category}, ${transaction.anomaly_score}, 
                                        ${transaction.fraud_indicator}, ${transaction.suspicious_flag},
                                        ${transaction.customer_name}, ${transaction.age}, ${transaction.address},
                                        ${transaction.account_balance}, ${transaction.last_login},
                                        ${transaction.merchant_name}, ${transaction.location}
                                    )
                                `;
                            }
                            console.log(`Imported batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(transactions.length/batchSize)}`);
                        }
                        
                        console.log("CSV import completed successfully");
                        resolve();
                    } catch (error) {
                        console.error("Error importing CSV data:", error);
                        reject(error);
                    }
                })
                .on('error', (error) => {
                    console.error("Error reading CSV file:", error);
                    reject(error);
                });
        });
    } catch (error) {
        console.error("Error in CSV import:", error);
    }
};

// Dashboard API endpoints

// Get dashboard metrics for authenticated user
app.get("/api/dashboard/metrics", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // For demo purposes, map user to customer IDs (in production, you'd have a proper mapping table)
        // Let's assign customer IDs based on user ID hash for consistent mapping
        const customerIds = await getCustomerIdsForUser(userId);
        
        if (customerIds.length === 0) {
            return res.json({
                totalTransactions: 0,
                fraudulentTransactions: 0,
                legitimateTransactions: 0,
                fraudRate: 0,
                totalAmount: 0,
                fraudAmount: 0
            });
        }

        const metrics = await sql`
            SELECT 
                COUNT(*) as total_transactions,
                SUM(CASE WHEN fraud_indicator = 1 THEN 1 ELSE 0 END) as fraudulent_transactions,
                SUM(CASE WHEN fraud_indicator = 0 THEN 1 ELSE 0 END) as legitimate_transactions,
                SUM(amount) as total_amount,
                SUM(CASE WHEN fraud_indicator = 1 THEN amount ELSE 0 END) as fraud_amount
            FROM user_transaction_details 
            WHERE customer_id = ANY(${customerIds})
        `;

        const result = metrics[0];
        const fraudRate = result.total_transactions > 0 ? 
            (result.fraudulent_transactions / result.total_transactions * 100) : 0;

        res.json({
            totalTransactions: parseInt(result.total_transactions),
            fraudulentTransactions: parseInt(result.fraudulent_transactions),
            legitimateTransactions: parseInt(result.legitimate_transactions),
            fraudRate: parseFloat(fraudRate.toFixed(2)),
            totalAmount: parseFloat(result.total_amount),
            fraudAmount: parseFloat(result.fraud_amount)
        });

    } catch (error) {
        console.error("Error fetching dashboard metrics:", error);
        res.status(500).json({ message: "Error fetching dashboard metrics" });
    }
});

// Get fraud trends over time
app.get("/api/dashboard/trends", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const customerIds = await getCustomerIdsForUser(userId);
        
        if (customerIds.length === 0) {
            return res.json([]);
        }

        const trends = await sql`
            SELECT 
                DATE_TRUNC('month', timestamp) as month,
                COUNT(*) as total,
                SUM(CASE WHEN fraud_indicator = 1 THEN 1 ELSE 0 END) as fraud,
                SUM(CASE WHEN fraud_indicator = 0 THEN 1 ELSE 0 END) as legitimate
            FROM user_transaction_details 
            WHERE customer_id = ANY(${customerIds})
            GROUP BY DATE_TRUNC('month', timestamp)
            ORDER BY month
        `;

        const formattedTrends = trends.map(row => ({
            month: new Date(row.month).toLocaleDateString('en-US', { month: 'short' }),
            total: parseInt(row.total),
            fraud: parseInt(row.fraud),
            legitimate: parseInt(row.legitimate)
        }));

        res.json(formattedTrends);

    } catch (error) {
        console.error("Error fetching fraud trends:", error);
        res.status(500).json({ message: "Error fetching fraud trends" });
    }
});

// Get fraud types distribution
app.get("/api/dashboard/fraud-types", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const customerIds = await getCustomerIdsForUser(userId);
        
        if (customerIds.length === 0) {
            return res.json([]);
        }

        const fraudTypes = await sql`
            SELECT 
                category,
                COUNT(*) as count,
                SUM(amount) as total_amount
            FROM user_transaction_details 
            WHERE customer_id = ANY(${customerIds}) AND fraud_indicator = 1
            GROUP BY category
            ORDER BY count DESC
        `;

        const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', '#ff9ff3', '#54a0ff'];
        
        const formattedTypes = fraudTypes.map((row, index) => ({
            name: row.category,
            value: parseInt(row.count),
            amount: parseFloat(row.total_amount),
            color: colors[index % colors.length]
        }));

        res.json(formattedTypes);

    } catch (error) {
        console.error("Error fetching fraud types:", error);
        res.status(500).json({ message: "Error fetching fraud types" });
    }
});

// Get risk distribution based on anomaly scores
app.get("/api/dashboard/risk-distribution", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const customerIds = await getCustomerIdsForUser(userId);
        
        if (customerIds.length === 0) {
            return res.json([]);
        }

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
            WHERE customer_id = ANY(${customerIds})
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
        
        const formattedDistribution = riskDistribution.map(row => ({
            level: row.risk_level,
            count: parseInt(row.count),
            percentage: totalTransactions > 0 ? 
                parseFloat(((parseInt(row.count) / totalTransactions) * 100).toFixed(1)) : 0
        }));

        res.json(formattedDistribution);

    } catch (error) {
        console.error("Error fetching risk distribution:", error);
        res.status(500).json({ message: "Error fetching risk distribution" });
    }
});

// Get recent alerts/transactions
app.get("/api/dashboard/recent-alerts", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const customerIds = await getCustomerIdsForUser(userId);
        
        if (customerIds.length === 0) {
            return res.json([]);
        }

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
            WHERE customer_id = ANY(${customerIds}) 
                AND (fraud_indicator = 1 OR suspicious_flag = 1 OR anomaly_score > 0.7)
            ORDER BY timestamp DESC
            LIMIT 10
        `;

        const formattedAlerts = recentAlerts.map(row => ({
            id: row.transaction_id,
            type: row.fraud_indicator === 1 ? 'Fraud Detected' : 
                  row.suspicious_flag === 1 ? 'Suspicious Activity' : 'High Risk Transaction',
            amount: `$${parseFloat(row.amount).toFixed(2)}`,
            time: new Date(row.timestamp).toLocaleString(),
            status: row.fraud_indicator === 1 ? 'blocked' : 
                   row.suspicious_flag === 1 ? 'pending' : 'reviewed',
            category: row.category,
            riskScore: parseFloat(row.anomaly_score).toFixed(3)
        }));

        res.json(formattedAlerts);

    } catch (error) {
        console.error("Error fetching recent alerts:", error);
        res.status(500).json({ message: "Error fetching recent alerts" });
    }
});

// Import CSV data for specific user
app.post("/api/import-csv-data", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { targetUserId } = req.body;
        
        // Only allow admin users or the target user to import data
        if (targetUserId && targetUserId !== userId) {
            return res.status(403).json({ message: "Unauthorized to import data for another user" });
        }
        
        const finalUserId = targetUserId || userId;
        
        // Check if data already exists for this user
        const existingData = await sql`
            SELECT COUNT(*) as count 
            FROM user_transaction_details 
            WHERE user_id = ${finalUserId}
        `;
        
        if (existingData[0].count > 0) {
            return res.status(409).json({ 
                message: "Transaction data already exists for this user",
                count: parseInt(existingData[0].count)
            });
        }

        // Read and parse the CSV data from sample_of_50_rows.csv
        const csvData = [
            {transaction_id: 1, customer_id: 1103, merchant_id: 2323, amount: 11.55670717, timestamp: '2023-01-01 00:00:00', category: 'Online', anomaly_score: 0.34973435, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1103', age: 46, address: 'Address 1103', account_balance: 16862.444127, last_login: '2024-12-28', merchant_name: 'Merchant 2323', location: 'Location 2323'},
            {transaction_id: 2, customer_id: 1436, merchant_id: 2872, amount: 8.8232113, timestamp: '2023-01-01 01:00:00', category: 'Other', anomaly_score: 0.175619197, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1436', age: 25, address: 'Address 1436', account_balance: 11237.878955, last_login: '2024-08-03', merchant_name: 'Merchant 2872', location: 'Location 2872'},
            {transaction_id: 3, customer_id: 1861, merchant_id: 2686, amount: 59.5871882, timestamp: '2023-01-01 02:00:00', category: 'Food', anomaly_score: 0.205262227, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1861', age: 21, address: 'Address 1861', account_balance: 3486.317752, last_login: '2023-03-25', merchant_name: 'Merchant 2686', location: 'Location 2686'},
            {transaction_id: 4, customer_id: 1271, merchant_id: 2792, amount: 122.53023296, timestamp: '2023-01-01 03:00:00', category: 'Retail', anomaly_score: 0.608556002, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1271', age: 52, address: 'Address 1271', account_balance: 14698.270528, last_login: '2024-09-06', merchant_name: 'Merchant 2792', location: 'Location 2792'},
            {transaction_id: 5, customer_id: 1107, merchant_id: 2626, amount: 148.15503875, timestamp: '2023-01-01 04:00:00', category: 'Other', anomaly_score: 0.141658771, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1107', age: 20, address: 'Address 1107', account_balance: 12204.902497, last_login: '2024-07-04', merchant_name: 'Merchant 2626', location: 'Location 2626'},
            {transaction_id: 6, customer_id: 1072, merchant_id: 2288, amount: 26.81044921, timestamp: '2023-01-01 05:00:00', category: 'Food', anomaly_score: 0.435939463, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1072', age: 62, address: 'Address 1072', account_balance: 14759.386492, last_login: '2023-01-13', merchant_name: 'Merchant 2288', location: 'Location 2288'},
            {transaction_id: 7, customer_id: 1701, merchant_id: 2943, amount: 91.14895373, timestamp: '2023-01-01 06:00:00', category: 'Online', anomaly_score: 0.308236533, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1701', age: 57, address: 'Address 1701', account_balance: 15510.059146, last_login: '2025-03-19', merchant_name: 'Merchant 2943', location: 'Location 2943'},
            {transaction_id: 8, customer_id: 1021, merchant_id: 2854, amount: 60.22917421, timestamp: '2023-01-01 07:00:00', category: 'Travel', anomaly_score: 0.455006399, fraud_indicator: 0, suspicious_flag: 1, customer_name: 'Customer 1021', age: 24, address: 'Address 1021', account_balance: 19520.50217, last_login: '2025-04-04', merchant_name: 'Merchant 2854', location: 'Location 2854'},
            {transaction_id: 9, customer_id: 1615, merchant_id: 2663, amount: 145.63758768, timestamp: '2023-01-01 08:00:00', category: 'Other', anomaly_score: 0.427549085, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1615', age: 44, address: 'Address 1615', account_balance: 11684.483961, last_login: '2024-11-23', merchant_name: 'Merchant 2663', location: 'Location 2663'},
            {transaction_id: 10, customer_id: 1122, merchant_id: 2962, amount: 127.10724385, timestamp: '2023-01-01 09:00:00', category: 'Other', anomaly_score: 0.278186168, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1122', age: 18, address: 'Address 1122', account_balance: 7162.001697, last_login: '2024-05-07', merchant_name: 'Merchant 2962', location: 'Location 2962'},
            {transaction_id: 11, customer_id: 1467, merchant_id: 2639, amount: 126.55766218, timestamp: '2023-01-01 10:00:00', category: 'Other', anomaly_score: 0.185240552, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1467', age: 44, address: 'Address 1467', account_balance: 13145.05886, last_login: '2023-09-25', merchant_name: 'Merchant 2639', location: 'Location 2639'},
            {transaction_id: 12, customer_id: 1215, merchant_id: 2155, amount: 72.96050817, timestamp: '2023-01-01 11:00:00', category: 'Retail', anomaly_score: 0.555317199, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1215', age: 33, address: 'Address 1215', account_balance: 1834.59383, last_login: '2024-06-08', merchant_name: 'Merchant 2155', location: 'Location 2155'},
            {transaction_id: 13, customer_id: 1331, merchant_id: 2490, amount: 65.14882784, timestamp: '2023-01-01 12:00:00', category: 'Other', anomaly_score: 0.503182058, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1331', age: 55, address: 'Address 1331', account_balance: 17999.247707, last_login: '2023-04-30', merchant_name: 'Merchant 2490', location: 'Location 2490'},
            {transaction_id: 14, customer_id: 1459, merchant_id: 2386, amount: 44.64402543, timestamp: '2023-01-01 13:00:00', category: 'Other', anomaly_score: 0.32184672, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1459', age: 24, address: 'Address 1459', account_balance: 2827.929721, last_login: '2025-08-27', merchant_name: 'Merchant 2386', location: 'Location 2386'},
            {transaction_id: 15, customer_id: 1088, merchant_id: 2986, amount: 13.17444701, timestamp: '2023-01-01 14:00:00', category: 'Travel', anomaly_score: 0.294037502, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1088', age: 61, address: 'Address 1088', account_balance: 6892.935339, last_login: '2023-12-19', merchant_name: 'Merchant 2986', location: 'Location 2986'},
            {transaction_id: 16, customer_id: 1373, merchant_id: 2785, amount: 130.38474456, timestamp: '2023-01-01 15:00:00', category: 'Other', anomaly_score: 0.125449385, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1373', age: 40, address: 'Address 1373', account_balance: 16407.034922, last_login: '2023-02-26', merchant_name: 'Merchant 2785', location: 'Location 2785'},
            {transaction_id: 17, customer_id: 1100, merchant_id: 2104, amount: 122.87064632, timestamp: '2023-01-01 16:00:00', category: 'Food', anomaly_score: 0.444401251, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1100', age: 58, address: 'Address 1100', account_balance: 12147.591377, last_login: '2023-02-09', merchant_name: 'Merchant 2104', location: 'Location 2104'},
            {transaction_id: 18, customer_id: 1872, merchant_id: 2929, amount: 149.95906263, timestamp: '2023-01-01 17:00:00', category: 'Retail', anomaly_score: 0.575768815, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1872', age: 28, address: 'Address 1872', account_balance: 8175.892645, last_login: '2025-06-04', merchant_name: 'Merchant 2929', location: 'Location 2929'},
            {transaction_id: 19, customer_id: 1664, merchant_id: 2393, amount: 149.51234138, timestamp: '2023-01-01 18:00:00', category: 'Travel', anomaly_score: 0.123810866, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1664', age: 59, address: 'Address 1664', account_balance: 9731.995358, last_login: '2023-12-02', merchant_name: 'Merchant 2393', location: 'Location 2393'},
            {transaction_id: 20, customer_id: 1131, merchant_id: 2811, amount: 85.53759731, timestamp: '2023-01-01 19:00:00', category: 'Food', anomaly_score: 0.141742475, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1131', age: 50, address: 'Address 1131', account_balance: 17163.674167, last_login: '2024-10-01', merchant_name: 'Merchant 2811', location: 'Location 2811'},
            {transaction_id: 21, customer_id: 1662, merchant_id: 2246, amount: 116.5031752, timestamp: '2023-01-01 20:00:00', category: 'Food', anomaly_score: 0.187275199, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1662', age: 53, address: 'Address 1662', account_balance: 7130.085528, last_login: '2023-06-22', merchant_name: 'Merchant 2246', location: 'Location 2246'},
            {transaction_id: 22, customer_id: 1309, merchant_id: 2176, amount: 141.99103083, timestamp: '2023-01-01 21:00:00', category: 'Online', anomaly_score: 0.191267286, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1309', age: 54, address: 'Address 1309', account_balance: 17458.168854, last_login: '2024-06-30', merchant_name: 'Merchant 2176', location: 'Location 2176'},
            {transaction_id: 23, customer_id: 1770, merchant_id: 2039, amount: 128.19887165, timestamp: '2023-01-01 22:00:00', category: 'Travel', anomaly_score: 0.275008619, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1770', age: 58, address: 'Address 1770', account_balance: 2218.621404, last_login: '2023-09-16', merchant_name: 'Merchant 2039', location: 'Location 2039'},
            {transaction_id: 24, customer_id: 1344, merchant_id: 2477, amount: 40.86547475, timestamp: '2023-01-01 23:00:00', category: 'Online', anomaly_score: 0.259473265, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1344', age: 34, address: 'Address 1344', account_balance: 15647.569526, last_login: '2025-06-06', merchant_name: 'Merchant 2477', location: 'Location 2477'},
            {transaction_id: 25, customer_id: 1492, merchant_id: 2682, amount: 70.32889962, timestamp: '2023-01-02 00:00:00', category: 'Food', anomaly_score: 0.116017338, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1492', age: 52, address: 'Address 1492', account_balance: 17027.178845, last_login: '2024-05-31', merchant_name: 'Merchant 2682', location: 'Location 2682'},
            {transaction_id: 26, customer_id: 1414, merchant_id: 2759, amount: 23.7281152, timestamp: '2023-01-02 01:00:00', category: 'Travel', anomaly_score: 0.5878549, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1414', age: 65, address: 'Address 1414', account_balance: 4045.44423, last_login: '2024-12-30', merchant_name: 'Merchant 2759', location: 'Location 2759'},
            {transaction_id: 27, customer_id: 1806, merchant_id: 2538, amount: 143.33739895, timestamp: '2023-01-02 02:00:00', category: 'Retail', anomaly_score: 0.141844276, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1806', age: 22, address: 'Address 1806', account_balance: 8891.757381, last_login: '2024-06-06', merchant_name: 'Merchant 2538', location: 'Location 2538'},
            {transaction_id: 28, customer_id: 1386, merchant_id: 2867, amount: 92.895322, timestamp: '2023-01-02 03:00:00', category: 'Online', anomaly_score: 0.267094092, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1386', age: 65, address: 'Address 1386', account_balance: 3727.245606, last_login: '2025-06-12', merchant_name: 'Merchant 2867', location: 'Location 2867'},
            {transaction_id: 29, customer_id: 1192, merchant_id: 2818, amount: 38.1532068, timestamp: '2023-01-02 04:00:00', category: 'Travel', anomaly_score: 0.169349402, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1192', age: 49, address: 'Address 1192', account_balance: 14278.780515, last_login: '2025-04-18', merchant_name: 'Merchant 2818', location: 'Location 2818'},
            {transaction_id: 30, customer_id: 1956, merchant_id: 2921, amount: 102.39659924, timestamp: '2023-01-02 05:00:00', category: 'Online', anomaly_score: 0.5051296, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1956', age: 20, address: 'Address 1956', account_balance: 10939.281477, last_login: '2023-04-27', merchant_name: 'Merchant 2921', location: 'Location 2921'},
            {transaction_id: 31, customer_id: 1277, merchant_id: 2408, amount: 94.62859487, timestamp: '2023-01-02 06:00:00', category: 'Other', anomaly_score: 0.215226301, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1277', age: 64, address: 'Address 1277', account_balance: 12888.805261, last_login: '2023-07-03', merchant_name: 'Merchant 2408', location: 'Location 2408'},
            {transaction_id: 32, customer_id: 1161, merchant_id: 2525, amount: 56.93359411, timestamp: '2023-01-02 07:00:00', category: 'Retail', anomaly_score: 0.302679284, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1161', age: 52, address: 'Address 1161', account_balance: 4331.495856, last_login: '2025-06-24', merchant_name: 'Merchant 2525', location: 'Location 2525'},
            {transaction_id: 33, customer_id: 1460, merchant_id: 2828, amount: 21.46585087, timestamp: '2023-01-02 08:00:00', category: 'Travel', anomaly_score: 0.604336895, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1460', age: 31, address: 'Address 1460', account_balance: 4629.04431, last_login: '2025-05-23', merchant_name: 'Merchant 2828', location: 'Location 2828'},
            {transaction_id: 34, customer_id: 1314, merchant_id: 2506, amount: 102.37811336, timestamp: '2023-01-02 09:00:00', category: 'Food', anomaly_score: 0.226442825, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1314', age: 65, address: 'Address 1314', account_balance: 1309.197847, last_login: '2023-04-26', merchant_name: 'Merchant 2506', location: 'Location 2506'},
            {transaction_id: 35, customer_id: 1022, merchant_id: 2903, amount: 80.44461663, timestamp: '2023-01-02 10:00:00', category: 'Other', anomaly_score: 0.330010235, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1022', age: 48, address: 'Address 1022', account_balance: 6780.316936, last_login: '2023-06-11', merchant_name: 'Merchant 2903', location: 'Location 2903'},
            {transaction_id: 36, customer_id: 1253, merchant_id: 2825, amount: 116.9861668, timestamp: '2023-01-02 11:00:00', category: 'Food', anomaly_score: 0.155267636, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1253', age: 48, address: 'Address 1253', account_balance: 11415.020896, last_login: '2024-08-01', merchant_name: 'Merchant 2825', location: 'Location 2825'},
            {transaction_id: 37, customer_id: 1748, merchant_id: 2036, amount: 80.42370766, timestamp: '2023-01-02 12:00:00', category: 'Other', anomaly_score: 0.264038354, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1748', age: 34, address: 'Address 1748', account_balance: 17229.730823, last_login: '2024-12-12', merchant_name: 'Merchant 2036', location: 'Location 2036'},
            {transaction_id: 38, customer_id: 1857, merchant_id: 2685, amount: 128.56631755, timestamp: '2023-01-02 13:00:00', category: 'Retail', anomaly_score: 0.387055571, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1857', age: 41, address: 'Address 1857', account_balance: 13505.085225, last_login: '2024-06-26', merchant_name: 'Merchant 2685', location: 'Location 2685'},
            {transaction_id: 39, customer_id: 1561, merchant_id: 2020, amount: 85.02649162, timestamp: '2023-01-02 14:00:00', category: 'Other', anomaly_score: 0.121958158, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1561', age: 40, address: 'Address 1561', account_balance: 8990.228306, last_login: '2024-08-09', merchant_name: 'Merchant 2020', location: 'Location 2020'},
            {transaction_id: 40, customer_id: 1475, merchant_id: 2321, amount: 86.33600587, timestamp: '2023-01-02 15:00:00', category: 'Online', anomaly_score: 0.230734368, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1475', age: 35, address: 'Address 1475', account_balance: 19085.842231, last_login: '2023-08-25', merchant_name: 'Merchant 2321', location: 'Location 2321'},
            {transaction_id: 41, customer_id: 1059, merchant_id: 2776, amount: 132.11477239, timestamp: '2023-01-02 16:00:00', category: 'Other', anomaly_score: 0.337432845, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1059', age: 31, address: 'Address 1059', account_balance: 14525.281411, last_login: '2025-04-18', merchant_name: 'Merchant 2776', location: 'Location 2776'},
            {transaction_id: 42, customer_id: 1511, merchant_id: 2512, amount: 63.5050156, timestamp: '2023-01-02 17:00:00', category: 'Travel', anomaly_score: 0.072410463, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1511', age: 32, address: 'Address 1511', account_balance: 18638.221456, last_login: '2023-03-07', merchant_name: 'Merchant 2512', location: 'Location 2512'},
            {transaction_id: 43, customer_id: 1682, merchant_id: 2400, amount: 24.43220813, timestamp: '2023-01-02 18:00:00', category: 'Online', anomaly_score: 0.378220735, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1682', age: 32, address: 'Address 1682', account_balance: 10787.965479, last_login: '2023-03-11', merchant_name: 'Merchant 2400', location: 'Location 2400'},
            {transaction_id: 44, customer_id: 1476, merchant_id: 2654, amount: 9.17348807, timestamp: '2023-01-02 19:00:00', category: 'Travel', anomaly_score: 0.3194344, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1476', age: 23, address: 'Address 1476', account_balance: 5548.633358, last_login: '2025-03-19', merchant_name: 'Merchant 2654', location: 'Location 2654'},
            {transaction_id: 45, customer_id: 1700, merchant_id: 2972, amount: 114.49490207, timestamp: '2023-01-02 20:00:00', category: 'Retail', anomaly_score: 0.19725972, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1700', age: 44, address: 'Address 1700', account_balance: 1530.120384, last_login: '2024-03-22', merchant_name: 'Merchant 2972', location: 'Location 2972'},
            {transaction_id: 46, customer_id: 1976, merchant_id: 2883, amount: 94.94488495, timestamp: '2023-01-02 21:00:00', category: 'Online', anomaly_score: 0.287172101, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1976', age: 32, address: 'Address 1976', account_balance: 14658.654604, last_login: '2024-02-20', merchant_name: 'Merchant 2883', location: 'Location 2883'},
            {transaction_id: 47, customer_id: 1783, merchant_id: 2471, amount: 107.09156637, timestamp: '2023-01-02 22:00:00', category: 'Other', anomaly_score: 0.600822192, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1783', age: 53, address: 'Address 1783', account_balance: 2865.408461, last_login: '2024-06-15', merchant_name: 'Merchant 2471', location: 'Location 2471'},
            {transaction_id: 48, customer_id: 1190, merchant_id: 2143, amount: 35.87980342, timestamp: '2023-01-02 23:00:00', category: 'Other', anomaly_score: 0.097122606, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1190', age: 25, address: 'Address 1190', account_balance: 6404.115001, last_login: '2024-03-16', merchant_name: 'Merchant 2143', location: 'Location 2143'},
            {transaction_id: 49, customer_id: 1958, merchant_id: 2092, amount: 24.77386396, timestamp: '2023-01-03 00:00:00', category: 'Online', anomaly_score: 0.275007354, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1958', age: 32, address: 'Address 1958', account_balance: 10883.182704, last_login: '2025-01-07', merchant_name: 'Merchant 2092', location: 'Location 2092'},
            {transaction_id: 50, customer_id: 1687, merchant_id: 2354, amount: 7.10897652, timestamp: '2023-01-03 01:00:00', category: 'Travel', anomaly_score: 0.504593399, fraud_indicator: 0, suspicious_flag: 0, customer_name: 'Customer 1687', age: 20, address: 'Address 1687', account_balance: 11506.123462, last_login: '2025-08-03', merchant_name: 'Merchant 2354', location: 'Location 2354'}
        ];

        console.log(`Importing ${csvData.length} transactions for user ${finalUserId}...`);
        
        // Insert all transactions with the user_id
        let insertedCount = 0;
        for (const transaction of csvData) {
            await sql`
                INSERT INTO user_transaction_details (
                    transaction_id, customer_id, merchant_id, amount, timestamp,
                    category, anomaly_score, fraud_indicator, suspicious_flag,
                    customer_name, age, address, account_balance, last_login,
                    merchant_name, location, user_id
                ) VALUES (
                    ${transaction.transaction_id}, ${transaction.customer_id}, 
                    ${transaction.merchant_id}, ${transaction.amount}, ${transaction.timestamp},
                    ${transaction.category}, ${transaction.anomaly_score}, 
                    ${transaction.fraud_indicator}, ${transaction.suspicious_flag},
                    ${transaction.customer_name}, ${transaction.age}, ${transaction.address},
                    ${transaction.account_balance}, ${transaction.last_login},
                    ${transaction.merchant_name}, ${transaction.location}, ${finalUserId}
                )
            `;
            insertedCount++;
        }
        
        console.log(`Successfully imported ${insertedCount} transactions for user ${finalUserId}`);
        
        res.json({
            message: "CSV data imported successfully",
            userId: finalUserId,
            recordsImported: insertedCount,
            totalRecords: csvData.length
        });

    } catch (error) {
        console.error("Error importing CSV data:", error);
        res.status(500).json({ 
            message: "Error importing CSV data", 
            error: error.message 
        });
    }
});

// Check if user has any transaction data - USER-SPECIFIC
app.get("/api/user/has-records", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        console.log(`🔍 Checking records for USER ID: ${userId}`);
        
        const recordCount = await sql`
            SELECT COUNT(*) as count 
            FROM user_transaction_details 
            WHERE user_id = ${userId}
        `;
        
        const count = parseInt(recordCount[0].count);
        const hasRecords = count > 0;
        
        console.log(`📊 USER ${userId} has ${count} records (hasRecords: ${hasRecords})`);
        
        res.json({
            hasRecords,
            recordCount: count,
            userId: userId // Include for verification
        });
        
    } catch (error) {
        console.error(`❌ Error checking records for user ${req.user?.id}:`, error);
        res.status(500).json({ message: "Error checking user records", error: error.message });
    }
});

// Debug endpoint to check user data
app.get("/api/debug/user-data", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Get all user data
        const allRecords = await sql`
            SELECT * FROM user_transaction_details 
            WHERE user_id = ${userId}
            ORDER BY created_at DESC
            LIMIT 10
        `;
        
        // Get count
        const recordCount = await sql`
            SELECT COUNT(*) as count 
            FROM user_transaction_details 
            WHERE user_id = ${userId}
        `;
        
        // Test analytics query
        const analyticsTest = await sql`
            SELECT 
                COUNT(*) as total_transactions,
                SUM(CASE WHEN fraud_indicator = 1 THEN 1 ELSE 0 END) as fraudulent_transactions,
                SUM(CASE WHEN fraud_indicator = 0 THEN 1 ELSE 0 END) as legitimate_transactions,
                AVG(anomaly_score) as avg_anomaly_score
            FROM user_transaction_details 
            WHERE user_id = ${userId}
        `;
        
        res.json({
            userId,
            totalRecords: parseInt(recordCount[0].count),
            sampleRecords: allRecords.map(record => ({
                id: record.id,
                transaction_id: record.transaction_id,
                amount: record.amount,
                category: record.category,
                fraud_indicator: record.fraud_indicator,
                created_at: record.created_at
            })),
            analyticsTest: analyticsTest[0],
            message: "Debug data for user - analytics test included"
        });
        
    } catch (error) {
        console.error("Error getting debug data:", error);
        res.status(500).json({ message: "Error getting debug data", error: error.message });
    }
});

// Test email functionality
app.post("/api/test-email", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Get user details
        const userDetails = await sql`
            SELECT first_name, last_name, email 
            FROM users 
            WHERE id = ${userId}
        `;
        
        if (userDetails.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }
        
        if (!process.env.EMAIL_USER) {
            return res.status(400).json({ 
                message: "Email not configured on server",
                hint: "Please configure EMAIL_USER and EMAIL_PASS in environment variables"
            });
        }
        
        const user = userDetails[0];
        const userName = `${user.first_name} ${user.last_name}`;
        
        // Send test email
        const testReportData = {
            totalRecords: 100,
            processedRecords: 95,
            fraudDetected: 5,
            fraudRate: 5.26,
            categories: [
                { category: 'Online', totalCount: 40, fraudCount: 3 },
                { category: 'Retail', totalCount: 35, fraudCount: 2 },
                { category: 'ATM', totalCount: 20, fraudCount: 0 }
            ]
        };
        
        console.log(`📧 Sending test email to ${user.email}...`);
        const emailResult = await sendTransactionReport(user.email, userName, testReportData);
        
        if (emailResult.success) {
            res.json({
                success: true,
                message: `Test email sent successfully to ${user.email}`,
                messageId: emailResult.messageId
            });
        } else {
            res.status(500).json({
                success: false,
                message: "Failed to send test email",
                error: emailResult.error
            });
        }
        
    } catch (error) {
        console.error("Error sending test email:", error);
        res.status(500).json({ 
            message: "Error sending test email", 
            error: error.message 
        });
    }
});

// Clear user's transaction data
app.delete("/api/user/clear-data", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const result = await sql`
            DELETE FROM user_transaction_details 
            WHERE user_id = ${userId}
        `;
        
        res.json({
            message: "User data cleared successfully",
            deletedCount: result.length || 0
        });
        
    } catch (error) {
        console.error("Error clearing user data:", error);
        res.status(500).json({ message: "Error clearing user data" });
    }
});

// Upload dataset for ML processing - USER-SPECIFIC DATA HANDLING
app.post("/api/ml/upload-dataset", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { dataset } = req.body;
        
        console.log(`🔍 Processing dataset for USER ID: ${userId}`);
        
        if (!dataset || !Array.isArray(dataset)) {
            return res.status(400).json({ 
                message: "Invalid dataset format. Expected array of records." 
            });
        }
        
        if (dataset.length === 0) {
            return res.status(400).json({ 
                message: "Dataset is empty" 
            });
        }
        
        // Check existing data count for THIS SPECIFIC USER
        const existingData = await sql`
            SELECT COUNT(*) as count 
            FROM user_transaction_details 
            WHERE user_id = ${userId}
        `;
        
        const existingCount = parseInt(existingData[0].count);
        console.log(`👤 User ${userId} currently has ${existingCount} records, adding ${dataset.length} new records`);
        
        let processedCount = 0;
        let fraudCount = 0;
        let errors = [];
        
        // Safe date parsing function
        const safeParseDate = (dateStr) => {
            if (!dateStr || dateStr === '' || dateStr === 'undefined' || dateStr === 'null') {
                return new Date();
            }
            
            let parsed = new Date(dateStr);
            if (isNaN(parsed.getTime())) {
                const cleanDate = dateStr.replace(/[^\d\-\/\s:]/g, '');
                parsed = new Date(cleanDate);
                if (isNaN(parsed.getTime())) {
                    return new Date();
                }
            }
            return parsed;
        };
        
        // Process each record in the dataset FOR THIS USER
        for (let i = 0; i < dataset.length; i++) {
            const record = dataset[i];
            
            try {
                // Generate unique transaction ID for this user
                const uniqueTransactionId = `${userId}_${Date.now()}_${i}`;
                
                const transactionData = {
                    transaction_id: uniqueTransactionId,
                    customer_id: parseInt(record.CustomerID || record.customer_id || (1000 + i)) || (1000 + i),
                    merchant_id: parseInt(record.MerchantID || record.merchant_id || (2000 + i)) || (2000 + i),
                    amount: parseFloat(record.Amount || record.amount || 0) || 0,
                    timestamp: safeParseDate(record.Timestamp || record.timestamp),
                    category: (record.Category || record.category || 'Other').toString().substring(0, 50),
                    anomaly_score: Math.min(Math.max(parseFloat(record.AnomalyScore || record.anomaly_score || 0) || 0, 0), 1),
                    customer_name: (record.Name || record.customer_name || `Customer ${i + 1}`).toString().substring(0, 100),
                    age: Math.min(Math.max(parseInt(record.Age || record.age || 30) || 30, 18), 100),
                    address: (record.Address || record.address || `Address ${i + 1}`).toString().substring(0, 255),
                    account_balance: parseFloat(record.AccountBalance || record.account_balance || 1000) || 1000,
                    last_login: safeParseDate(record.LastLogin || record.last_login),
                    merchant_name: (record.MerchantName || record.merchant_name || `Merchant ${i + 1}`).toString().substring(0, 100),
                    location: (record.Location || record.location || `Location ${i + 1}`).toString().substring(0, 100)
                };
                
                // Prepare features for ML model
                const features = {
                    amount: transactionData.amount,
                    merchant_id: transactionData.merchant_id,
                    customer_id: transactionData.customer_id,
                    category: transactionData.category,
                    age: transactionData.age,
                    account_balance: transactionData.account_balance,
                    anomaly_score: transactionData.anomaly_score
                };
                
                // Get ML prediction
                let fraudIndicator = 0;
                let suspiciousFlag = 0;
                
                try {
                    const modelResponse = await callPythonModelService(features);
                    fraudIndicator = modelResponse.prediction.is_fraud ? 1 : 0;
                    suspiciousFlag = modelResponse.prediction.risk_level === 'High' ? 1 : 0;
                    
                    if (fraudIndicator === 1) {
                        fraudCount++;
                    }
                } catch (modelError) {
                    // Fallback fraud detection
                    fraudIndicator = transactionData.anomaly_score > 0.7 ? 1 : 0;
                    suspiciousFlag = transactionData.anomaly_score > 0.5 ? 1 : 0;
                    if (fraudIndicator === 1) fraudCount++;
                }
                
                // Insert record with USER ID - CRITICAL FOR USER SEGREGATION
                const insertResult = await sql`
                    INSERT INTO user_transaction_details (
                        user_id, transaction_id, customer_id, merchant_id, amount, timestamp,
                        category, anomaly_score, fraud_indicator, suspicious_flag,
                        customer_name, age, address, account_balance, last_login,
                        merchant_name, location
                    ) VALUES (
                        ${userId}, ${transactionData.transaction_id}, ${transactionData.customer_id}, 
                        ${transactionData.merchant_id}, ${transactionData.amount}, ${transactionData.timestamp},
                        ${transactionData.category}, ${transactionData.anomaly_score}, 
                        ${fraudIndicator}, ${suspiciousFlag},
                        ${transactionData.customer_name}, ${transactionData.age}, ${transactionData.address},
                        ${transactionData.account_balance}, ${transactionData.last_login},
                        ${transactionData.merchant_name}, ${transactionData.location}
                    )
                    RETURNING id
                `;
                
                processedCount++;
                
            } catch (recordError) {
                console.error(`❌ Error processing record ${i + 1} for user ${userId}:`, recordError.message);
                errors.push(`Record ${i + 1}: ${recordError.message}`);
            }
        }
        
        // Verify data was inserted for THIS USER
        const finalCount = await sql`
            SELECT COUNT(*) as count 
            FROM user_transaction_details 
            WHERE user_id = ${userId}
        `;
        
        const totalRecordsNow = parseInt(finalCount[0].count);
        const fraudRate = processedCount > 0 ? (fraudCount / processedCount) * 100 : 0;
        
        console.log(`✅ USER ${userId} processing complete: ${processedCount}/${dataset.length} records processed, ${fraudCount} fraud detected`);
        console.log(`📊 USER ${userId} now has ${totalRecordsNow} total records (was ${existingCount})`);
        
        // Send email report to user
        try {
            // Get user details for email
            const userDetails = await sql`
                SELECT first_name, last_name, email 
                FROM users 
                WHERE id = ${userId}
            `;
            
            if (userDetails.length > 0 && process.env.EMAIL_USER) {
                const user = userDetails[0];
                const userName = `${user.first_name} ${user.last_name}`;
                
                // Get category breakdown for email
                const categoryData = await sql`
                    SELECT 
                        category,
                        COUNT(*) as total_count,
                        SUM(CASE WHEN fraud_indicator = 1 THEN 1 ELSE 0 END) as fraud_count
                    FROM user_transaction_details 
                    WHERE user_id = ${userId}
                    GROUP BY category
                    ORDER BY fraud_count DESC
                    LIMIT 5
                `;
                
                const reportData = {
                    totalRecords: dataset.length,
                    processedRecords: processedCount,
                    fraudDetected: fraudCount,
                    fraudRate: parseFloat(fraudRate.toFixed(2)),
                    categories: categoryData.map(row => ({
                        category: row.category,
                        totalCount: parseInt(row.total_count),
                        fraudCount: parseInt(row.fraud_count)
                    }))
                };
                
                console.log(`📧 Sending email report to ${user.email}...`);
                const emailResult = await sendTransactionReport(user.email, userName, reportData);
                
                if (emailResult.success) {
                    console.log(`✅ Email report sent successfully to ${user.email}`);
                } else {
                    console.log(`⚠️ Failed to send email report: ${emailResult.error}`);
                }
            } else {
                console.log('ℹ️ Email not configured or user not found, skipping email report');
            }
        } catch (emailError) {
            console.error('❌ Error sending email report:', emailError);
            // Don't fail the main request if email fails
        }
        
        res.json({
            success: true,
            userId: userId, // Include user ID in response
            summary: {
                totalRecords: dataset.length,
                processedRecords: processedCount,
                fraudDetected: fraudCount,
                fraudRate: parseFloat(fraudRate.toFixed(2)),
                errors: errors.length,
                existingRecords: existingCount,
                totalRecordsNow: totalRecordsNow
            },
            message: `Successfully processed ${processedCount} records for your account. ${fraudCount} fraud cases detected. You now have ${totalRecordsNow} total records. Email report sent to your registered email.`,
            errors: errors.slice(0, 10)
        });
        
    } catch (error) {
        console.error(`❌ Error processing dataset for user ${req.user?.id}:`, error);
        res.status(500).json({ 
            message: "Error processing dataset",
            error: error.message 
        });
    }
});

// Get user's transaction data
app.get("/api/user/records", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const records = await sql`
            SELECT * FROM user_transaction_details 
            WHERE user_id = ${userId}
            ORDER BY created_at DESC
            LIMIT 100
        `;
        
        res.json({
            records: records.map(record => ({
                id: record.id,
                transactionId: record.transaction_id,
                customerId: record.customer_id,
                merchantId: record.merchant_id,
                amount: record.amount,
                timestamp: record.timestamp,
                category: record.category,
                anomalyScore: record.anomaly_score,
                fraudIndicator: record.fraud_indicator,
                suspiciousFlag: record.suspicious_flag,
                customerName: record.customer_name,
                age: record.age,
                address: record.address,
                accountBalance: record.account_balance,
                lastLogin: record.last_login,
                merchantName: record.merchant_name,
                location: record.location,
                createdAt: record.created_at
            }))
        });
        
    } catch (error) {
        console.error("Error fetching user records:", error);
        res.status(500).json({ message: "Error fetching user records" });
    }
});

// Get user analytics data for dashboard - USER-SPECIFIC ONLY
app.get("/api/user/analytics", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        console.log(`📊 Fetching analytics for USER ID: ${userId}`);
        
        // Get basic metrics FOR THIS USER ONLY
        const metrics = await sql`
            SELECT 
                COUNT(*) as total_transactions,
                SUM(CASE WHEN fraud_indicator = 1 THEN 1 ELSE 0 END) as fraudulent_transactions,
                SUM(CASE WHEN fraud_indicator = 0 THEN 1 ELSE 0 END) as legitimate_transactions,
                SUM(amount) as total_amount,
                SUM(CASE WHEN fraud_indicator = 1 THEN amount ELSE 0 END) as fraud_amount,
                AVG(anomaly_score) as avg_anomaly_score
            FROM user_transaction_details 
            WHERE user_id = ${userId}
        `;
        
        // Get fraud by category FOR THIS USER ONLY
        const fraudByCategory = await sql`
            SELECT 
                category,
                COUNT(*) as total_count,
                SUM(CASE WHEN fraud_indicator = 1 THEN 1 ELSE 0 END) as fraud_count,
                SUM(amount) as total_amount
            FROM user_transaction_details 
            WHERE user_id = ${userId}
            GROUP BY category
            ORDER BY fraud_count DESC
        `;
        
        // Get monthly trends FOR THIS USER ONLY
        const monthlyTrends = await sql`
            SELECT 
                TO_CHAR(DATE_TRUNC('month', timestamp), 'YYYY-MM') as month,
                COUNT(*) as total,
                SUM(CASE WHEN fraud_indicator = 1 THEN 1 ELSE 0 END) as fraud,
                SUM(CASE WHEN fraud_indicator = 0 THEN 1 ELSE 0 END) as legitimate
            FROM user_transaction_details 
            WHERE user_id = ${userId}
            GROUP BY DATE_TRUNC('month', timestamp)
            ORDER BY DATE_TRUNC('month', timestamp)
        `;
        
        // Get risk distribution FOR THIS USER ONLY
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
            WHERE user_id = ${userId}
            GROUP BY 
                CASE 
                    WHEN anomaly_score <= 0.25 THEN 'Low Risk'
                    WHEN anomaly_score <= 0.50 THEN 'Medium Risk'
                    WHEN anomaly_score <= 0.75 THEN 'High Risk'
                    ELSE 'Critical Risk'
                END
            ORDER BY count DESC
        `;
        
        const result = metrics[0];
        const totalTransactions = parseInt(result.total_transactions);
        const fraudulentTransactions = parseInt(result.fraudulent_transactions);
        const fraudRate = totalTransactions > 0 ? (fraudulentTransactions / totalTransactions * 100) : 0;
        
        // Format data for frontend
        const analyticsData = {
            userId: userId, // Include user ID for verification
            metrics: {
                totalTransactions: totalTransactions,
                fraudulentTransactions: fraudulentTransactions,
                legitimateTransactions: parseInt(result.legitimate_transactions),
                fraudRate: parseFloat(fraudRate.toFixed(2)),
                totalAmount: parseFloat(result.total_amount || 0),
                fraudAmount: parseFloat(result.fraud_amount || 0),
                avgAnomalyScore: parseFloat((parseFloat(result.avg_anomaly_score) || 0).toFixed(3))
            },
            fraudByCategory: fraudByCategory.map(row => ({
                category: row.category,
                totalCount: parseInt(row.total_count),
                fraudCount: parseInt(row.fraud_count),
                totalAmount: parseFloat(row.total_amount || 0),
                fraudRate: row.total_count > 0 ? parseFloat((row.fraud_count / row.total_count * 100).toFixed(1)) : 0
            })),
            monthlyTrends: monthlyTrends.map(row => ({
                month: row.month,
                total: parseInt(row.total),
                fraud: parseInt(row.fraud),
                legitimate: parseInt(row.legitimate)
            })),
            riskDistribution: riskDistribution.map(row => ({
                level: row.risk_level,
                count: parseInt(row.count),
                percentage: totalTransactions > 0 ? 
                    parseFloat(((parseInt(row.count) / totalTransactions) * 100).toFixed(1)) : 0
            }))
        };
        
        console.log(`✅ Analytics for USER ${userId}: ${totalTransactions} transactions, ${fraudulentTransactions} fraud cases`);
        
        res.json(analyticsData);
        
    } catch (error) {
        console.error(`❌ Error fetching analytics for user ${req.user?.id}:`, error);
        res.status(500).json({ message: "Error fetching user analytics", error: error.message });
    }
});

// Retry pending records
app.post("/api/ml/retry-pending", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const pendingRecords = await sql`
            SELECT id, raw_input 
            FROM user_records 
            WHERE user_id = ${userId} AND status = 'pending'
            ORDER BY created_at ASC
            LIMIT 10
        `;
        
        let successCount = 0;
        let failCount = 0;
        
        for (const record of pendingRecords) {
            try {
                const modelResponse = await callPythonModelService(record.raw_input);
                
                await sql`
                    UPDATE user_records 
                    SET model_output_json = ${JSON.stringify(modelResponse.prediction)},
                        model_version = ${modelResponse.model_version || 'v1.0'},
                        status = 'done',
                        error_message = NULL,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = ${record.id}
                `;
                
                successCount++;
                
            } catch (modelError) {
                await sql`
                    UPDATE user_records 
                    SET error_message = ${modelError.message},
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = ${record.id}
                `;
                
                failCount++;
            }
        }
        
        res.json({
            processed: pendingRecords.length,
            successful: successCount,
            failed: failCount
        });
        
    } catch (error) {
        console.error("Error retrying pending records:", error);
        res.status(500).json({ message: "Error retrying pending records" });
    }
});


// Helper function to call Python model service for single record
const callPythonModelService = async (featureVector) => {
    
    try {
        const response = await axios.post('http://localhost:5000/predict', {
            features: featureVector
        }, {
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        return {
            prediction: response.data.prediction,
            model_version: response.data.model_version || 'v1.0'
        };
        
    } catch (error) {
        if (error.code === 'ECONNREFUSED') {
            throw new Error('Python model service is not available');
        }
        throw new Error(`Model service error: ${error.message}`);
    }
};

// Helper function to call Python model service for batch dataset
const callPythonModelServiceBatch = async (dataset) => {
    
    try {
        const response = await axios.post('http://localhost:5000/predict-batch', {
            dataset: dataset
        }, {
            timeout: 120000, // 2 minutes for batch processing
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        return response.data;
        
    } catch (error) {
        if (error.code === 'ECONNREFUSED') {
            throw new Error('Python model service is not available');
        }
        throw new Error(`Batch model service error: ${error.message}`);
    }
};



// Helper function to get customer IDs for a user
const getCustomerIdsForUser = async (userId) => {
    try {
        // First, try to get customer IDs directly associated with this user
        const userTransactions = await sql`
            SELECT DISTINCT customer_id 
            FROM user_transaction_details 
            WHERE user_id = ${userId}
        `;
        
        if (userTransactions.length > 0) {
            return userTransactions.map(row => row.customer_id);
        }
        
        // If no direct association, fall back to the original logic
        const userIdNum = parseInt(userId.replace(/-/g, '').substring(0, 8), 16) % 1000;
        const baseCustomerId = 1000 + userIdNum;
        
        const customerIds = [];
        for (let i = 0; i < 3; i++) {
            customerIds.push(baseCustomerId + i);
        }
        
        const existingIds = await sql`
            SELECT DISTINCT customer_id 
            FROM user_transaction_details 
            WHERE customer_id = ANY(${customerIds})
        `;
        
        if (existingIds.length === 0) {
            const randomIds = await sql`
                SELECT DISTINCT customer_id 
                FROM user_transaction_details 
                ORDER BY RANDOM() 
                LIMIT 3
            `;
            return randomIds.map(row => row.customer_id);
        }
        
        return existingIds.map(row => row.customer_id);
        
    } catch (error) {
        console.error("Error getting customer IDs for user:", error);
        return [];
    }
};

// Error handling middleware
app.use((err, req, res, next) => {
    console.error("Unhandled error:", err);
    res.status(500).json({
        message: "Internal server error"
    });
});

// 404 handler - must be last
app.use((req, res) => {
    res.status(404).json({
        message: "Route not found",
        path: req.originalUrl
    });
});

// Initialize database and start server
const PORT = process.env.PORT || 1729;

const startServer = async () => {
    try {
        console.log("Starting Fraud Detection Server...");
        await initializeDatabase();
        
        // Import CSV data after database initialization
        await importCSVData();

        app.listen(PORT, () => {
            console.log("server is running at http://localhost:1729/")
        });
    } catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
};

startServer();