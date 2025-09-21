# 🛡️ Simple Fraud Detection Setup

## Quick Start (3 Steps)

### 1. Install Dependencies
```bash
# Install Python packages
pip install -r requirements.txt

# Install backend packages
cd backend && npm install && cd ..

# Install frontend packages
cd frontend/fraud-detection-main && npm install && cd ../..
```

### 2. Configure Database
Edit `backend/.env`:
```
DB_URL=your_postgresql_connection_string
JWT_SECRET=your_secret_key
PORT=1729
```

### 3. Start System
```bash
python start.py
```

## Test Integration
```bash
python test_integration.py
```

## Manual Start (Alternative)

**Terminal 1 - ML Service:**
```bash
python ml_service.py
```

**Terminal 2 - Backend:**
```bash
cd backend && node server.js
```

**Terminal 3 - Frontend:**
```bash
cd frontend/fraud-detection-main && npm start
```

## Access
- Frontend: http://localhost:3000
- Backend API: http://localhost:1729
- ML Service: http://localhost:5000

## Usage Flow
1. **Register** new user account
2. **Upload CSV** dataset with transaction data
3. **ML Processing** - System automatically detects fraud
4. **View Results** - Analytics dashboard with charts

## CSV Format Required
```
TransactionID,CustomerID,MerchantID,Amount,Category,AnomalyScore,Age,AccountBalance,Timestamp,Name,Address,MerchantName,Location
```

## Troubleshooting
- **ML Service fails**: Check Python dependencies
- **Backend fails**: Check database connection in .env
- **Frontend fails**: Check if backend is running on port 1729
- **Integration issues**: Run `python test_integration.py`

That's it! 🎉