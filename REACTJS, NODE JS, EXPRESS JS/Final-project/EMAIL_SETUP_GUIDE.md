# Email Reporting Setup Guide

## Overview
The fraud detection system now automatically sends detailed email reports to users after they upload and process their transaction datasets.

## Features Added

### 📧 Automatic Email Reports
- **Sent after each dataset upload**
- **Professional HTML email template**
- **Comprehensive fraud analysis summary**
- **Category breakdown and risk assessment**
- **Actionable recommendations**

### 🧪 Test Email Functionality
- **Test Email button** in the dashboard
- **Verify email configuration** without uploading data
- **Sample report** with realistic data

## Email Configuration

### 1. Update Environment Variables

Add these variables to your `backend/.env` file:

```env
# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=Fraud Detection System <your-email@gmail.com>
```

### 2. Gmail Setup (Recommended)

#### Step 1: Enable 2-Factor Authentication
1. Go to your Google Account settings
2. Enable 2-Factor Authentication if not already enabled

#### Step 2: Generate App Password
1. Go to Google Account → Security → 2-Step Verification
2. Click "App passwords" at the bottom
3. Select "Mail" and "Other (custom name)"
4. Enter "Fraud Detection System"
5. Copy the generated 16-character password
6. Use this password as `EMAIL_PASS` in your .env file

#### Step 3: Update .env File
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASS=abcd efgh ijkl mnop
EMAIL_FROM=Fraud Detection System <your-gmail@gmail.com>
```

### 3. Other Email Providers

#### Outlook/Hotmail
```env
EMAIL_HOST=smtp-mail.outlook.com
EMAIL_PORT=587
EMAIL_USER=your-email@outlook.com
EMAIL_PASS=your-password
```

#### Yahoo Mail
```env
EMAIL_HOST=smtp.mail.yahoo.com
EMAIL_PORT=587
EMAIL_USER=your-email@yahoo.com
EMAIL_PASS=your-app-password
```

## Email Report Content

### 📊 Report Includes:
- **Header**: Professional branding with fraud detection theme
- **Metrics Summary**: Total records, processed count, fraud detected, fraud rate
- **Risk Assessment**: Color-coded risk levels (Low/Medium/High)
- **Category Breakdown**: Top 5 categories with fraud counts
- **Data Quality**: Processing success rate
- **Recommendations**: Actionable next steps
- **Professional Footer**: Contact information and disclaimers

### 🎨 Email Template Features:
- **Responsive HTML design**
- **Color-coded metrics** (green for low risk, red for high risk)
- **Professional styling** with gradients and cards
- **Mobile-friendly layout**
- **Plain text fallback** for email clients that don't support HTML

## Testing Email Functionality

### 1. Using the Dashboard
1. Login to your account
2. Navigate to the analytics dashboard
3. Click the "📧 Test Email Report" button
4. Check your email inbox for the test report

### 2. Manual Testing
```javascript
// Test email endpoint
POST /api/test-email
Authorization: Bearer <your-jwt-token>

// Response
{
  "success": true,
  "message": "Test email sent successfully to user@example.com",
  "messageId": "message-id-from-email-provider"
}
```

## Troubleshooting

### Common Issues

#### 1. "Email not configured on server"
- **Solution**: Add EMAIL_USER and EMAIL_PASS to your .env file
- **Check**: Restart your backend server after updating .env

#### 2. "Authentication failed"
- **Gmail**: Use App Password, not your regular password
- **Other providers**: Check if 2FA is required
- **Solution**: Verify EMAIL_USER and EMAIL_PASS are correct

#### 3. "Connection timeout"
- **Check**: EMAIL_HOST and EMAIL_PORT are correct
- **Firewall**: Ensure port 587 is not blocked
- **Network**: Try different network if behind corporate firewall

#### 4. Emails going to spam
- **Solution**: Add sender email to your contacts
- **Check**: Spam/junk folder
- **Whitelist**: Add the sender domain to your email whitelist

### Debug Steps

1. **Check Environment Variables**
   ```bash
   # In backend directory
   node -e "require('dotenv').config(); console.log(process.env.EMAIL_USER)"
   ```

2. **Test Email Configuration**
   ```bash
   # Use the test email button in dashboard
   # Or call the API directly
   curl -X POST http://localhost:1729/api/test-email \
        -H "Authorization: Bearer YOUR_JWT_TOKEN"
   ```

3. **Check Server Logs**
   - Look for email-related logs in your backend console
   - Success: "✅ Email sent successfully"
   - Error: "❌ Error sending email"

## Email Report Triggers

### Automatic Sending
- **When**: After successful dataset upload and processing
- **Condition**: Only if EMAIL_USER is configured
- **Failure**: Won't affect the main upload process
- **Retry**: No automatic retry (manual test available)

### Manual Testing
- **When**: User clicks "Test Email Report" button
- **Data**: Uses sample data for demonstration
- **Purpose**: Verify email configuration without uploading real data

## Security Considerations

### Email Security
- **App Passwords**: Use app-specific passwords, not main account passwords
- **Environment Variables**: Never commit email credentials to version control
- **SMTP Security**: Uses TLS encryption (port 587)
- **Data Privacy**: Only sends summary statistics, not raw transaction data

### Data Protection
- **No Sensitive Data**: Emails contain only aggregated statistics
- **User Consent**: Emails are sent to the user's registered email only
- **Opt-out**: Users can disable by not configuring EMAIL_USER
- **Secure Transport**: All email communication is encrypted

## Sample Email Report

```
Subject: 🛡️ Fraud Detection Report - 5 fraud cases detected (5.3% rate)

Hello John Doe,

Your transaction dataset has been successfully processed:

📊 Summary:
- Total Records: 95
- Processed: 95  
- Fraud Detected: 5
- Fraud Rate: 5.3%

Risk Level: Medium Risk

📈 Top Categories:
- Online: 40 transactions (3 fraud cases)
- Retail: 35 transactions (2 fraud cases)  
- ATM: 20 transactions (0 fraud cases)

🔍 Next Steps:
- Review flagged transactions in your dashboard
- Investigate high-risk categories
- Consider additional security measures
- Upload more data to improve accuracy

You can view detailed analytics in your dashboard.

Best regards,
Fraud Detection System Team
```

## Installation

### 1. Install Dependencies
```bash
cd backend
npm install nodemailer
```

### 2. Update Package.json
The nodemailer dependency has been added to package.json:
```json
{
  "dependencies": {
    "nodemailer": "^6.9.7"
  }
}
```

### 3. Restart Server
```bash
cd backend
npm start
```

## Conclusion

The email reporting feature enhances the fraud detection system by:
- **Immediate Notifications**: Users get instant reports after data processing
- **Professional Communication**: Well-formatted, informative emails
- **Easy Testing**: Built-in test functionality
- **Secure Implementation**: Uses industry-standard email security
- **User-Friendly**: Simple setup with clear error messages

Users will now receive comprehensive fraud detection reports via email every time they upload and process transaction data, making the system more engaging and informative.