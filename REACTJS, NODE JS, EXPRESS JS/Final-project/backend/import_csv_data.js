const { neon } = require("@neondatabase/serverless");
const dotenv = require("dotenv");

dotenv.config();

// Database connection
const sql = neon(process.env.DB_URL);

const importCSVDataForUser = async () => {
    try {
        const targetUserId = "ee5b124c-e77a-4f20-844c-e9d0ad4d9543";
        
        // Check if data already exists for this user
        const existingData = await sql`
            SELECT COUNT(*) as count 
            FROM user_transaction_details 
            WHERE user_id = ${targetUserId}
        `;
        
        if (existingData[0].count > 0) {
            console.log(`Transaction data already exists for user ${targetUserId}`);
            console.log(`Existing records: ${existingData[0].count}`);
            return;
        }

        // CSV data from sample_of_50_rows.csv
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

        console.log(`Importing ${csvData.length} transactions for user ${targetUserId}...`);
        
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
                    ${transaction.merchant_name}, ${transaction.location}, ${targetUserId}
                )
            `;
            insertedCount++;
        }
        
        console.log(`Successfully imported ${insertedCount} transactions for user ${targetUserId}`);
        
        // Verify the import
        const verifyData = await sql`
            SELECT COUNT(*) as count 
            FROM user_transaction_details 
            WHERE user_id = ${targetUserId}
        `;
        
        console.log(`Verification: ${verifyData[0].count} records found for user ${targetUserId}`);

    } catch (error) {
        console.error("Error importing CSV data:", error);
    }
};

// Run the import
importCSVDataForUser().then(() => {
    console.log("Import process completed");
    process.exit(0);
}).catch((error) => {
    console.error("Import process failed:", error);
    process.exit(1);
});