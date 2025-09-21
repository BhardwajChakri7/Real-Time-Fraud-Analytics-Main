#!/usr/bin/env python3
"""
Simple test script to verify ML service and backend integration
"""

import requests
import json
import time

def test_ml_service():
    """Test ML service directly"""
    print("🧪 Testing ML Service...")
    
    try:
        # Test health endpoint
        response = requests.get('http://localhost:5000/health', timeout=5)
        if response.status_code == 200:
            print("✅ ML Service health check passed")
        else:
            print("❌ ML Service health check failed")
            return False
        
        # Test prediction endpoint
        test_features = {
            'features': {
                'amount': 150.50,
                'merchant_id': 1234,
                'customer_id': 5678,
                'category': 'Online',
                'age': 35,
                'account_balance': 5000.0,
                'anomaly_score': 0.3
            }
        }
        
        response = requests.post('http://localhost:5000/predict', 
                               json=test_features, 
                               timeout=10)
        
        if response.status_code == 200:
            result = response.json()
            print(f"✅ ML Prediction successful: {result['prediction']}")
            return True
        else:
            print(f"❌ ML Prediction failed: {response.text}")
            return False
            
    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to ML service. Is it running on port 5000?")
        return False
    except Exception as e:
        print(f"❌ ML Service test error: {e}")
        return False

def test_backend():
    """Test backend service"""
    print("🧪 Testing Backend Service...")
    
    try:
        # Test health endpoint
        response = requests.get('http://localhost:1729/', timeout=5)
        if response.status_code == 200:
            print("✅ Backend health check passed")
            return True
        else:
            print("❌ Backend health check failed")
            return False
            
    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to backend. Is it running on port 1729?")
        return False
    except Exception as e:
        print(f"❌ Backend test error: {e}")
        return False

def main():
    print("🛡️ FRAUD DETECTION INTEGRATION TEST")
    print("=" * 50)
    
    # Test ML service
    ml_ok = test_ml_service()
    time.sleep(1)
    
    # Test backend
    backend_ok = test_backend()
    
    print("\n📊 TEST RESULTS:")
    print(f"ML Service: {'✅ PASS' if ml_ok else '❌ FAIL'}")
    print(f"Backend: {'✅ PASS' if backend_ok else '❌ FAIL'}")
    
    if ml_ok and backend_ok:
        print("\n🎉 All services are working correctly!")
        print("🌐 You can now access the frontend at http://localhost:3000")
    else:
        print("\n⚠️ Some services are not working. Please check:")
        if not ml_ok:
            print("  - Start ML service: python ml_service.py")
        if not backend_ok:
            print("  - Start backend: cd backend && node server.js")

if __name__ == '__main__':
    main()