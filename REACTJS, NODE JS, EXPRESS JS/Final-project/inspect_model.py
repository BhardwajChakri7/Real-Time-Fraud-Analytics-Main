#!/usr/bin/env python3
"""
Script to inspect the fraud detection model structure
"""

import pickle
import numpy as np
import pandas as pd

def inspect_model():
    try:
        with open('fraud_detection_model_fixed.pkl', 'rb') as f:
            model = pickle.load(f)
        
        print("=== Model Inspection ===")
        print(f"Model type: {type(model)}")
        print(f"Model: {model}")
        
        # Check if it's a pipeline or direct model
        if hasattr(model, 'steps'):
            print("This is a Pipeline with steps:")
            for i, (name, step) in enumerate(model.steps):
                print(f"  Step {i}: {name} -> {type(step)}")
        
        # Check for feature information
        if hasattr(model, 'feature_names_in_'):
            print(f"Feature names: {model.feature_names_in_}")
        if hasattr(model, 'n_features_in_'):
            print(f"Number of features: {model.n_features_in_}")
        if hasattr(model, 'classes_'):
            print(f"Classes: {model.classes_}")
            
        # Try a test prediction with dummy data
        print("\n=== Testing with dummy data ===")
        
        # Create test data - try different feature counts
        for n_features in [7, 10, 15, 20]:
            try:
                test_data = np.random.rand(1, n_features)
                prediction = model.predict(test_data)
                print(f"✅ Success with {n_features} features: {prediction}")
                
                if hasattr(model, 'predict_proba'):
                    proba = model.predict_proba(test_data)
                    print(f"   Probabilities: {proba}")
                break
                
            except Exception as e:
                print(f"❌ Failed with {n_features} features: {str(e)}")
                
        return True
        
    except Exception as e:
        print(f"Error loading model: {e}")
        return False

if __name__ == "__main__":
    inspect_model()