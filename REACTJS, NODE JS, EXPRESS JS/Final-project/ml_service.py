#!/usr/bin/env python3
"""
Simple ML Service for Real-time Fraud Detection
Integrates with the backend to provide fraud predictions
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import pandas as pd
import numpy as np
import os
import logging
import traceback

app = Flask(__name__)
CORS(app)

# Setup logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Global model
model = None
MODEL_VERSION = "1.0"

def load_fraud_model():
    """Load the fraud detection model"""
    global model
    try:
        model_path = "fraud_detection_model_fixed.pkl"
        if os.path.exists(model_path):
            logger.info("📁 Found model file, attempting to load...")
            with open(model_path, 'rb') as f:
                model = pickle.load(f)
            logger.info("✅ Fraud detection model loaded successfully")
            return True
        else:
            logger.warning("⚠️ Model file not found, using rule-based detection")
            model = create_rule_based_model()
            return True
    except Exception as e:
        logger.error(f"❌ Error loading model: {e}")
        logger.error(f"Traceback: {traceback.format_exc()}")
        logger.info("🔄 Falling back to rule-based model")
        model = create_rule_based_model()
        return True

def create_rule_based_model():
    """Create a simple rule-based model as fallback"""
    class RuleBasedModel:
        def predict(self, data):
            """Simple rule-based fraud detection"""
            predictions = []
            for row in data:
                # Extract features
                amount = row[0] if len(row) > 0 else 0
                anomaly_score = row[6] if len(row) > 6 else 0
                
                # Simple fraud logic
                fraud_score = 0
                if amount > 1000:
                    fraud_score += 0.3
                if anomaly_score > 0.7:
                    fraud_score += 0.5
                if amount > 5000:
                    fraud_score += 0.2
                
                predictions.append(1 if fraud_score > 0.5 else 0)
            return predictions
        
        def predict_proba(self, data):
            """Return prediction probabilities"""
            predictions = self.predict(data)
            probabilities = []
            for pred in predictions:
                if pred == 1:
                    probabilities.append([0.2, 0.8])  # [not_fraud, fraud]
                else:
                    probabilities.append([0.9, 0.1])
            return probabilities
    
    return RuleBasedModel()

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None,
        'version': MODEL_VERSION
    })

@app.route('/predict', methods=['POST'])
def predict():
    """Main prediction endpoint for backend integration"""
    try:
        data = request.get_json()
        
        if not data or 'features' not in data:
            return jsonify({'error': 'Missing features in request'}), 400
        
        features = data['features']
        logger.info(f"🔍 Received prediction request for features: {list(features.keys())}")
        
        # Convert features to model input format
        feature_array = [
            float(features.get('amount', 0)),
            int(features.get('merchant_id', 0)),
            int(features.get('customer_id', 0)),
            hash(features.get('category', 'Other')) % 1000,  # Simple encoding
            int(features.get('age', 30)),
            float(features.get('account_balance', 0)),
            float(features.get('anomaly_score', 0))
        ]
        
        # Make prediction
        prediction = model.predict([feature_array])[0]
        probabilities = model.predict_proba([feature_array])[0]
        fraud_probability = float(probabilities[1])
        
        # Determine risk level
        if fraud_probability > 0.8:
            risk_level = 'High'
        elif fraud_probability > 0.5:
            risk_level = 'Medium'
        else:
            risk_level = 'Low'
        
        result = {
            'prediction': {
                'is_fraud': bool(prediction),
                'fraud_probability': fraud_probability,
                'risk_level': risk_level,
                'confidence': fraud_probability if prediction else (1 - fraud_probability)
            },
            'model_version': MODEL_VERSION
        }
        
        logger.info(f"✅ Prediction: fraud={prediction}, probability={fraud_probability:.3f}, risk={risk_level}")
        return jsonify(result)
        
    except Exception as e:
        logger.error(f"❌ Prediction error: {e}")
        logger.error(f"Traceback: {traceback.format_exc()}")
        return jsonify({
            'error': f'Prediction failed: {str(e)}',
            'model_version': MODEL_VERSION
        }), 500

@app.route('/predict-batch', methods=['POST'])
def predict_batch():
    """Batch prediction endpoint"""
    try:
        data = request.get_json()
        
        if not data or 'dataset' not in data:
            return jsonify({'error': 'Missing dataset in request'}), 400
        
        dataset = data['dataset']
        logger.info(f"🔍 Received batch prediction request for {len(dataset)} records")
        
        if not isinstance(dataset, list) or len(dataset) == 0:
            return jsonify({'error': 'Dataset must be a non-empty list'}), 400
        
        results = []
        fraud_count = 0
        
        for i, record in enumerate(dataset):
            try:
                # Convert record to features
                features = {
                    'amount': float(record.get('Amount', record.get('amount', 0))),
                    'merchant_id': int(record.get('MerchantID', record.get('merchant_id', 0))),
                    'customer_id': int(record.get('CustomerID', record.get('customer_id', 0))),
                    'category': record.get('Category', record.get('category', 'Other')),
                    'age': int(record.get('Age', record.get('age', 30))),
                    'account_balance': float(record.get('AccountBalance', record.get('account_balance', 0))),
                    'anomaly_score': float(record.get('AnomalyScore', record.get('anomaly_score', 0)))
                }
                
                # Make prediction for this record
                feature_array = [
                    features['amount'],
                    features['merchant_id'],
                    features['customer_id'],
                    hash(features['category']) % 1000,
                    features['age'],
                    features['account_balance'],
                    features['anomaly_score']
                ]
                
                prediction = model.predict([feature_array])[0]
                probabilities = model.predict_proba([feature_array])[0]
                fraud_probability = float(probabilities[1])
                
                if prediction:
                    fraud_count += 1
                
                results.append({
                    'index': i,
                    'is_fraud': bool(prediction),
                    'fraud_probability': fraud_probability,
                    'risk_level': 'High' if fraud_probability > 0.8 else 'Medium' if fraud_probability > 0.5 else 'Low'
                })
                
            except Exception as record_error:
                logger.warning(f"⚠️ Error processing record {i}: {record_error}")
                results.append({
                    'index': i,
                    'is_fraud': False,
                    'fraud_probability': 0.0,
                    'risk_level': 'Low',
                    'error': str(record_error)
                })
        
        fraud_rate = fraud_count / len(dataset) if len(dataset) > 0 else 0
        
        response = {
            'predictions': results,
            'summary': {
                'total_records': len(dataset),
                'fraud_detected': fraud_count,
                'fraud_rate': fraud_rate,
                'processed_successfully': len([r for r in results if 'error' not in r])
            },
            'model_version': MODEL_VERSION
        }
        
        logger.info(f"✅ Batch prediction completed: {len(dataset)} records, {fraud_count} fraud detected ({fraud_rate:.2%})")
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"❌ Batch prediction error: {e}")
        logger.error(f"Traceback: {traceback.format_exc()}")
        return jsonify({
            'error': f'Batch prediction failed: {str(e)}',
            'model_version': MODEL_VERSION
        }), 500

@app.route('/', methods=['GET'])
def root():
    """Root endpoint"""
    return jsonify({
        'service': 'ML Fraud Detection Service',
        'version': MODEL_VERSION,
        'status': 'running'
    })

if __name__ == '__main__':
    logger.info("🚀 Starting ML Fraud Detection Service...")
    
    # Load model
    load_fraud_model()
    
    # Start server
    app.run(host='0.0.0.0', port=5000, debug=False)
    logger.info("✅ ML Service running on http://localhost:5000")