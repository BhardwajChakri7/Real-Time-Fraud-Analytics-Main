

import pandas as pd
import pickle
import os
import sys

try:
    from Model import FraudDetectionPipeline
    print("✓ Successfully imported FraudDetectionPipeline")
except ImportError as e:
    print(f"❌ Error importing Model: {e}")
    sys.exit(1)

def test_fraud_detection_fixed():
    """
    Fixed version that handles the aggregate features issue properly
    """
    print("FRAUD DETECTION MODEL TESTING - AGGREGATE FEATURES FIXED")
    print("="*70)
    
    # 1. Load the trained model
    model_file = 'fraud_detection_model_fixed.pkl'
    if not os.path.exists(model_file):
        print(f"❌ Model file '{model_file}' not found!")
        return False
    
    try:
        print(f"Loading model from '{model_file}'...")
        pipeline = pickle.load(open(model_file, 'rb'))
        print("✓ Model loaded successfully")
    except Exception as e:
        print(f"❌ Error loading model: {e}")
        return False
    
    # 2. Load test data
    data_file = "C:/Users/GANESH/Downloads/large_balanced_dataset_70_30.csv"
    
    if not os.path.exists(data_file):
        print(f"❌ Data file not found: {data_file}")
        return False
    
    try:
        print(f"Loading test data from '{data_file}'...")
        new_data = pd.read_csv(data_file)
        print(f"✓ Data loaded successfully: {new_data.shape}")
        print(f"Columns: {list(new_data.columns)}")
        
    except Exception as e:
        print(f"❌ Error loading data: {e}")
        return False
    
    # 3. **THE CRITICAL FIX**: Use is_training=True to generate aggregate features
    try:
        print("\n🔧 APPLYING CRITICAL FIX FOR AGGREGATE FEATURES...")
        print("Processing data with is_training=True to generate aggregate features...")
        
        # Remove target column if it exists for prediction
        prediction_data = new_data.copy()
        target_cols = ['FraudIndicator', 'Fraud', 'Target', 'Label']
        actual_target = None
        
        for col in target_cols:
            if col in prediction_data.columns:
                print(f"Saving actual target column '{col}' for evaluation")
                actual_target = prediction_data[col].copy()
                prediction_data = prediction_data.drop(col, axis=1)
                break
        
        # **KEY FIX**: Process data with is_training=True to generate aggregates
        processed_data = pipeline.preprocess_data(prediction_data, is_training=True)
        
        print(f"✓ Data processed with aggregate features")
        print(f"Processed data shape: {processed_data.shape}")
        
        # Apply the same preprocessing pipeline steps
        X_processed = pipeline.preprocessor.transform(processed_data)
        
        if pipeline.imputer is not None:
            X_processed = pipeline.imputer.transform(X_processed)
            
        X_selected = pipeline.feature_selector.transform(X_processed)
        
        # Generate predictions using the processed features
        predictions = pipeline.model.predict(X_selected)
        probabilities = pipeline.model.predict_proba(X_selected)[:, 1]
        
        print(f"✓ Predictions generated successfully: {len(predictions)} predictions")
        
        # Show prediction distribution
        fraud_count = sum(predictions)
        non_fraud_count = len(predictions) - fraud_count
        fraud_rate = (fraud_count / len(predictions)) * 100
        
        print(f"\nPREDICTION RESULTS:")
        print(f"  Total predictions: {len(predictions)}")
        print(f"  Fraud predictions: {fraud_count}")
        print(f"  Non-fraud predictions: {non_fraud_count}")
        print(f"  Fraud rate: {fraud_rate:.2f}%")
        print(f"  Average fraud probability: {probabilities.mean():.3f}")
        
    except Exception as e:
        print(f"❌ Error making predictions: {e}")
        print("\nDetailed error information:")
        import traceback
        traceback.print_exc()
        return False
    
    # 4. Save results with evaluation if actual targets available
    try:
        # Create results dataframe
        result_data = new_data.copy()
        result_data['Predicted_Fraud'] = predictions
        result_data['Fraud_Probability'] = probabilities
        
        # Add risk categories
        result_data['Risk_Category'] = pd.cut(probabilities, 
                                            bins=[0, 0.3, 0.7, 1.0], 
                                            labels=['Low', 'Medium', 'High'])
        
        # If we have actual target values, calculate performance metrics
        if actual_target is not None:
            from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score
            
            accuracy = accuracy_score(actual_target, predictions)
            precision = precision_score(actual_target, predictions, zero_division=0)
            recall = recall_score(actual_target, predictions, zero_division=0)
            f1 = f1_score(actual_target, predictions, zero_division=0)
            auc = roc_auc_score(actual_target, probabilities)
            
            print(f"\nMODEL PERFORMANCE ON TEST DATA:")
            print(f"  Accuracy:  {accuracy:.4f}")
            print(f"  Precision: {precision:.4f}")
            print(f"  Recall:    {recall:.4f}")
            print(f"  F1-Score:  {f1:.4f}")
            print(f"  AUC Score: {auc:.4f}")
            
            # Add actual values to results
            result_data['Actual_Fraud'] = actual_target
            result_data['Correct_Prediction'] = (predictions == actual_target)
        
        # Save results
        output_file = 'predictions_output_fixed.csv'
        result_data.to_csv(output_file, index=False)
        print(f"\n✓ Predictions saved to '{output_file}'")
        
        # Show sample of high-risk predictions
        high_risk = result_data[result_data['Risk_Category'] == 'High'].head()
        if len(high_risk) > 0:
            print(f"\nSAMPLE HIGH-RISK TRANSACTIONS:")
            print(high_risk[['TransactionID', 'Amount', 'Fraud_Probability', 'Predicted_Fraud']].to_string())
        
        return True
        
    except Exception as e:
        print(f"❌ Error saving results: {e}")
        return False

def create_training_data_for_aggregates():
    """
    Alternative solution: Create a version that uses training data to build aggregates
    """
    print("\nALTERNATIVE FIX: Using training data for aggregates...")
    
    # Load both training and test data
    training_file = "C:/Users/GANESH/Downloads/combined_dataset.csv"  # Your original training file
    test_file = "C:/Users/GANESH/Downloads/large_balanced_dataset_70_30.csv"
    
    if os.path.exists(training_file) and os.path.exists(test_file):
        try:
            # Load training data to get aggregates
            train_data = pd.read_csv(training_file)
            test_data = pd.read_csv(test_file)
            
            # Combine for aggregate calculation, then separate
            combined_data = pd.concat([train_data, test_data], ignore_index=True)
            
            # Load model and use combined data for preprocessing
            pipeline = pickle.load(open('fraud_detection_model_fixed.pkl', 'rb'))
            
            # Process with combined data to ensure aggregates are available
            processed_combined = pipeline.preprocess_data(combined_data, is_training=True)
            
            # Extract only the test portion
            test_processed = processed_combined.tail(len(test_data))
            
            print("✓ Alternative approach successful")
            return test_processed
            
        except Exception as e:
            print(f"❌ Alternative approach failed: {e}")
            return None
    
    return None

if __name__ == "__main__":
    success = test_fraud_detection_fixed()
    
    if not success:
        print("\n🔄 Trying alternative approach...")
        alternative_result = create_training_data_for_aggregates()
        if alternative_result is not None:
            print("✓ Alternative approach worked!")
        else:
            print("❌ All approaches failed.")
    
    if success:
        print("\n🎉 Test completed successfully!")
        print("\n📋 SUMMARY OF THE FIX:")
        print("The main issue was that aggregate features (Customer_Amount_mean, etc.)")
        print("were only created during training (is_training=True) but not during")
        print("prediction (is_training=False). The fix ensures these features are")
        print("generated for prediction data as well.")
    else:
        print("\n❌ Test failed. The model requires aggregate features that are")
        print("computed from the entire dataset during training.")