# Let me analyze the structure of the files to understand the complete workflow
# First, let's create a simplified backend structure

# Create the Flask backend that integrates with the fraud detection model
backend_code = '''
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import pandas as pd
import pickle
import os
import json
import numpy as np
from datetime import datetime
import traceback
from sklearn.metrics import classification_report, accuracy_score, precision_score, recall_score, f1_score
import warnings
warnings.filterwarnings('ignore')

# Import the custom FraudDetectionPipeline
try:
    from Model import FraudDetectionPipeline
    print("✓ Successfully imported FraudDetectionPipeline")
except ImportError as e:
    print(f"❌ Error importing Model: {e}")

app = Flask(__name__)
CORS(app)

# Global variables to store model and results
model_pipeline = None
latest_results = None

class FraudAPI:
    def __init__(self):
        self.model_path = "fraud_detection_model_fixed.pkl"
        self.load_model()
    
    def load_model(self):
        """Load the trained fraud detection model"""
        global model_pipeline
        try:
            if os.path.exists(self.model_path):
                with open(self.model_path, 'rb') as f:
                    model_pipeline = pickle.load(f)
                print("✓ Model loaded successfully")
                return True
            else:
                print(f"❌ Model file not found: {self.model_path}")
                return False
        except Exception as e:
            print(f"❌ Error loading model: {e}")
            return False
    
    def process_uploaded_file(self, file_path):
        """Process uploaded CSV/Excel file and generate predictions"""
        global latest_results, model_pipeline
        
        try:
            # Read the uploaded file
            if file_path.endswith('.csv'):
                df = pd.read_csv(file_path)
            elif file_path.endswith('.xlsx') or file_path.endswith('.xls'):
                df = pd.read_excel(file_path)
            else:
                raise ValueError("Unsupported file format")
            
            print(f"✓ File loaded: {df.shape}")
            
            if model_pipeline is None:
                raise ValueError("Model not loaded")
            
            # Prepare data for prediction
            prediction_data = df.copy()
            
            # Check if target column exists for evaluation
            target_cols = ['FraudIndicator', 'Fraud', 'Target', 'Label']
            actual_target = None
            
            for col in target_cols:
                if col in prediction_data.columns:
                    actual_target = prediction_data[col].copy()
                    prediction_data = prediction_data.drop(col, axis=1)
                    break
            
            # Generate predictions
            processed_data = model_pipeline.preprocess_data(prediction_data, is_training=True)
            
            # Apply preprocessing pipeline
            X_processed = model_pipeline.preprocessor.transform(processed_data)
            if model_pipeline.imputer is not None:
                X_processed = model_pipeline.imputer.transform(X_processed)
            X_selected = model_pipeline.feature_selector.transform(X_processed)
            
            # Get predictions and probabilities
            predictions = model_pipeline.model.predict(X_selected)
            probabilities = model_pipeline.model.predict_proba(X_selected)[:, 1]
            
            # Create results dataframe
            result_data = df.copy()
            result_data['Predicted_Fraud'] = predictions
            result_data['Fraud_Probability'] = probabilities
            result_data['Risk_Category'] = pd.cut(probabilities,
                                                bins=[0, 0.3, 0.7, 1.0],
                                                labels=['Low', 'Medium', 'High'])
            
            # Calculate metrics if actual target is available
            metrics = {}
            if actual_target is not None:
                metrics = {
                    'accuracy': float(accuracy_score(actual_target, predictions)),
                    'precision': float(precision_score(actual_target, predictions, zero_division=0)),
                    'recall': float(recall_score(actual_target, predictions, zero_division=0)),
                    'f1_score': float(f1_score(actual_target, predictions, zero_division=0))
                }
                
                # Classification report
                report = classification_report(actual_target, predictions, output_dict=True, zero_division=0)
                metrics['classification_report'] = report
            
            # Prediction statistics
            fraud_count = int(sum(predictions))
            total_count = len(predictions)
            fraud_rate = (fraud_count / total_count) * 100
            
            stats = {
                'total_transactions': total_count,
                'fraud_predictions': fraud_count,
                'non_fraud_predictions': total_count - fraud_count,
                'fraud_rate': round(fraud_rate, 2),
                'average_fraud_probability': float(probabilities.mean()),
                'high_risk_transactions': int(sum(result_data['Risk_Category'] == 'High')),
                'medium_risk_transactions': int(sum(result_data['Risk_Category'] == 'Medium')),
                'low_risk_transactions': int(sum(result_data['Risk_Category'] == 'Low'))
            }
            
            # Store results globally
            latest_results = {
                'data': result_data,
                'metrics': metrics,
                'stats': stats,
                'timestamp': datetime.now().isoformat()
            }
            
            return {
                'status': 'success',
                'metrics': metrics,
                'stats': stats,
                'message': 'File processed successfully'
            }
            
        except Exception as e:
            error_msg = f"Error processing file: {str(e)}"
            print(error_msg)
            traceback.print_exc()
            return {
                'status': 'error',
                'message': error_msg
            }

# Initialize the API
fraud_api = FraudAPI()

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/login', methods=['POST'])
def login():
    """Handle login authentication"""
    data = request.get_json()
    username = data.get('username', '')
    password = data.get('password', '')
    
    # Simple authentication (in production, use proper authentication)
    if username == 'admin' and password == 'fraud2024':
        return jsonify({'status': 'success', 'message': 'Login successful'})
    else:
        return jsonify({'status': 'error', 'message': 'Invalid credentials'})

@app.route('/api/upload', methods=['POST'])
def upload_file():
    """Handle file upload and processing"""
    try:
        if 'file' not in request.files:
            return jsonify({'status': 'error', 'message': 'No file uploaded'})
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'status': 'error', 'message': 'No file selected'})
        
        # Save uploaded file
        filename = file.filename
        file_path = os.path.join('uploads', filename)
        os.makedirs('uploads', exist_ok=True)
        file.save(file_path)
        
        # Process the file
        result = fraud_api.process_uploaded_file(file_path)
        
        # Clean up uploaded file
        if os.path.exists(file_path):
            os.remove(file_path)
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)})

@app.route('/api/analytics', methods=['GET'])
def get_analytics():
    """Get analytics data for visualization"""
    global latest_results
    
    try:
        if latest_results is None:
            return jsonify({'status': 'error', 'message': 'No data available'})
        
        # Prepare data for visualization
        data = latest_results['data']
        
        # Risk distribution
        risk_distribution = data['Risk_Category'].value_counts().to_dict()
        
        # Fraud probability distribution
        prob_bins = pd.cut(data['Fraud_Probability'], bins=10)
        prob_distribution = prob_bins.value_counts().sort_index().to_dict()
        
        # Convert interval indices to string for JSON serialization
        prob_dist_clean = {}
        for interval, count in prob_distribution.items():
            prob_dist_clean[f"{interval.left:.2f}-{interval.right:.2f}"] = int(count)
        
        # Top high-risk transactions
        high_risk = data[data['Risk_Category'] == 'High'].nlargest(10, 'Fraud_Probability')
        high_risk_list = []
        
        for _, row in high_risk.iterrows():
            transaction = {
                'id': str(row.get('TransactionID', row.name)),
                'amount': float(row.get('Amount', 0)),
                'probability': float(row['Fraud_Probability']),
                'prediction': int(row['Predicted_Fraud'])
            }
            high_risk_list.append(transaction)
        
        analytics_data = {
            'status': 'success',
            'risk_distribution': risk_distribution,
            'probability_distribution': prob_dist_clean,
            'high_risk_transactions': high_risk_list,
            'metrics': latest_results['metrics'],
            'stats': latest_results['stats'],
            'timestamp': latest_results['timestamp']
        }
        
        return jsonify(analytics_data)
        
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
'''

# Save the backend code
with open('fraud_backend.py', 'w') as f:
    f.write(backend_code)

print("✓ Backend Flask application created: fraud_backend.py")