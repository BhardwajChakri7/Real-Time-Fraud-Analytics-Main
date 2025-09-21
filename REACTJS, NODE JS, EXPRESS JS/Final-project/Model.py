import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score, accuracy_score, precision_score, recall_score, f1_score
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from imblearn.over_sampling import SMOTE
import xgboost as xgb
import pickle
import warnings
warnings.filterwarnings('ignore')

class FraudDetectionPipeline:


    def __init__(self):
        self.preprocessor = None
        self.feature_selector = None
        self.model = None
        self.selected_features = None
        self.balancer = None
        self.imputer = None

    def preprocess_data(self, df, is_training=True):
        """
        Comprehensive data preprocessing and feature engineering
        FIXED: Proper handling of NaN values
        """
        data = df.copy()

        # Feature engineering for datetime columns BEFORE handling missing values
        if 'Timestamp' in data.columns:
            data['Timestamp'] = pd.to_datetime(data['Timestamp'], errors='coerce')
            data['Hour'] = data['Timestamp'].dt.hour
            data['DayOfWeek'] = data['Timestamp'].dt.dayofweek
            data['Month'] = data['Timestamp'].dt.month
            data['IsWeekend'] = (data['DayOfWeek'] >= 5).astype(int)

        if 'LastLogin' in data.columns:
            data['LastLogin'] = pd.to_datetime(data['LastLogin'], errors='coerce')
            if 'Timestamp' in data.columns:
                data['DaysSinceLastLogin'] = (data['Timestamp'] - data['LastLogin']).dt.days

        # Customer-level aggregations (if CustomerID exists)
        if 'CustomerID' in data.columns and is_training:
            try:
                agg_dict = {}
                if 'Amount' in data.columns:
                    agg_dict['Amount'] = ['mean', 'std', 'count', 'max', 'min']
                if 'AnomalyScore' in data.columns:
                    agg_dict['AnomalyScore'] = ['mean', 'max']
                if 'AccountBalance' in data.columns:
                    agg_dict['AccountBalance'] = ['mean']

                if agg_dict:
                    customer_stats = data.groupby('CustomerID').agg(agg_dict).round(2)
                    customer_stats.columns = ['_'.join(col).strip() for col in customer_stats.columns.values]
                    customer_stats = customer_stats.add_prefix('Customer_')
                    customer_stats.reset_index(inplace=True)
                    data = data.merge(customer_stats, on='CustomerID', how='left')
            except Exception as e:
                print(f"Warning: Customer aggregation failed: {e}")

        # Merchant-level aggregations (if MerchantID exists)  
        if 'MerchantID' in data.columns and is_training:
            try:
                agg_dict = {}
                if 'Amount' in data.columns:
                    agg_dict['Amount'] = ['mean', 'count', 'std']
                if 'AnomalyScore' in data.columns:
                    agg_dict['AnomalyScore'] = ['mean', 'max']

                if agg_dict:
                    merchant_stats = data.groupby('MerchantID').agg(agg_dict).round(2)
                    merchant_stats.columns = ['_'.join(col).strip() for col in merchant_stats.columns.values]
                    merchant_stats = merchant_stats.add_prefix('Merchant_')
                    merchant_stats.reset_index(inplace=True)
                    data = data.merge(merchant_stats, on='MerchantID', how='left')
            except Exception as e:
                print(f"Warning: Merchant aggregation failed: {e}")

        # Risk-based feature engineering with NaN handling
        if 'Amount' in data.columns and 'AccountBalance' in data.columns:
            data['AmountToBalanceRatio'] = data['Amount'] / (data['AccountBalance'] + 1)
            data['AmountToBalanceRatio'] = data['AmountToBalanceRatio'].replace([np.inf, -np.inf], np.nan)

        if 'Amount' in data.columns:
            amount_95th = data['Amount'].quantile(0.95)
            data['HighAmountFlag'] = (data['Amount'] > amount_95th).astype(int)

        if 'AnomalyScore' in data.columns:
            data['HighAnomalyFlag'] = (data['AnomalyScore'] > 0.7).astype(int)

        if 'AccountBalance' in data.columns:
            balance_10th = data['AccountBalance'].quantile(0.1)
            data['LowBalanceFlag'] = (data['AccountBalance'] < balance_10th).astype(int)

        if 'DaysSinceLastLogin' in data.columns:
            data['RecentLoginFlag'] = (data['DaysSinceLastLogin'] < 7).astype(int)

        # Drop unnecessary columns
        drop_cols = ['TransactionID', 'Timestamp', 'Name', 'Address', 'LastLogin', 
                     'MerchantName', 'Location']
        data = data.drop(columns=[col for col in drop_cols if col in data.columns])

        # CRITICAL: Handle missing values AFTER feature engineering
        print(f"   Missing values before cleaning: {data.isnull().sum().sum()}")

        # Fill missing values
        numeric_cols = data.select_dtypes(include=[np.number]).columns
        for col in numeric_cols:
            if data[col].isnull().sum() > 0:
                if col.endswith('_count') or col.endswith('Flag'):
                    data[col].fillna(0, inplace=True)
                else:
                    data[col].fillna(data[col].median(), inplace=True)

        categorical_cols = data.select_dtypes(include=['object']).columns
        for col in categorical_cols:
            if data[col].isnull().sum() > 0:
                data[col].fillna(data[col].mode()[0] if len(data[col].mode()) > 0 else 'Unknown', inplace=True)

        print(f"   Missing values after cleaning: {data.isnull().sum().sum()}")

        return data

    def fit(self, df, target_column='FraudIndicator'):
        """
        Fit the complete pipeline with proper NaN handling
        """
        print("="*70)
        print("         TRAINING FRAUD DETECTION PIPELINE (FIXED VERSION)")
        print("="*70)

        # Preprocess data
        print("1. Preprocessing data...")
        processed_data = self.preprocess_data(df, is_training=True)

        # Separate features and target
        if target_column not in processed_data.columns:
            available_targets = [col for col in processed_data.columns if 'fraud' in col.lower() or 'target' in col.lower()]
            if available_targets:
                target_column = available_targets[0]
                print(f"   Using target column: {target_column}")
            else:
                raise ValueError(f"Target column '{target_column}' not found. Available columns: {list(processed_data.columns)}")

        X = processed_data.drop([target_column], axis=1, errors='ignore')
        y = processed_data[target_column]

        print(f"   Dataset shape: {X.shape}")
        print(f"   Target distribution: {y.value_counts().to_dict()}")
        imbalance_ratio = y.value_counts()[0] / y.value_counts()[1]
        print(f"   Imbalance ratio: 1:{imbalance_ratio:.1f}")

        # Handle categorical and numerical features
        categorical_features = X.select_dtypes(include=['object']).columns.tolist()
        numerical_features = X.select_dtypes(include=['number']).columns.tolist()

        print(f"   Categorical features: {len(categorical_features)}")
        print(f"   Numerical features: {len(numerical_features)}")

        # Create preprocessing pipeline with imputation
        transformers = []

        if numerical_features:
            transformers.append(('num', 
                               StandardScaler(), 
                               numerical_features))

        if categorical_features:
            transformers.append(('cat', 
                               OneHotEncoder(drop='first', sparse_output=False, handle_unknown='ignore'), 
                               categorical_features))

        self.preprocessor = ColumnTransformer(transformers=transformers)

        # Fit and transform features
        print("2. Applying preprocessing...")
        X_processed = self.preprocessor.fit_transform(X)

        # CRITICAL: Check for NaN values after preprocessing
        if np.isnan(X_processed).any():
            print("   Warning: NaN values detected after preprocessing. Applying imputation...")
            self.imputer = SimpleImputer(strategy='median')
            X_processed = self.imputer.fit_transform(X_processed)
            print(f"   NaN values after imputation: {np.isnan(X_processed).sum()}")

        # Get feature names
        feature_names = []
        if numerical_features:
            feature_names.extend(numerical_features)
        if categorical_features:
            cat_features = self.preprocessor.named_transformers_['cat'].get_feature_names_out(categorical_features)
            feature_names.extend(list(cat_features))

        print("3. Selecting features...")
        # Feature selection with NaN check
        k_features = min(15, X_processed.shape[1])
        self.feature_selector = SelectKBest(f_classif, k=k_features)

        # Final NaN check before feature selection
        if np.isnan(X_processed).any():
            raise ValueError("Still have NaN values before feature selection!")

        X_selected = self.feature_selector.fit_transform(X_processed, y)

        # Get selected feature names
        selected_mask = self.feature_selector.get_support()
        self.selected_features = [feature_names[i] for i in range(len(feature_names)) if selected_mask[i]]

        print(f"   Selected {k_features} best features")

        # Train-test split
        print("4. Splitting data...")
        X_train, X_test, y_train, y_test = train_test_split(
            X_selected, y, test_size=0.2, random_state=42, stratify=y
        )

        # Balance data using SMOTE
        print("5. Balancing data with SMOTE...")
        try:
            k_neighbors = min(3, y_train.sum()-1) if y_train.sum() > 1 else 1
            self.balancer = SMOTE(random_state=42, k_neighbors=k_neighbors)
            X_train_balanced, y_train_balanced = self.balancer.fit_resample(X_train, y_train)
            print(f"   After balancing: {np.bincount(y_train_balanced)} samples")
        except Exception as e:
            print(f"   SMOTE failed: {e}. Using original data.")
            X_train_balanced, y_train_balanced = X_train, y_train

        # Train XGBoost model
        print("6. Training XGBoost model...")
        self.model = xgb.XGBClassifier(
            n_estimators=200,
            learning_rate=0.1,
            max_depth=4,
            min_child_weight=1,
            subsample=0.8,
            colsample_bytree=0.8,
            random_state=42,
            eval_metric='logloss',
            use_label_encoder=False
        )

        self.model.fit(X_train_balanced, y_train_balanced)

        # Evaluate model
        print("7. Evaluating model...")
        y_pred = self.model.predict(X_test)
        y_pred_proba = self.model.predict_proba(X_test)[:, 1]

        auc_score = roc_auc_score(y_test, y_pred_proba)
        accuracy = accuracy_score(y_test, y_pred)
        precision = precision_score(y_test, y_pred, zero_division=0)
        recall = recall_score(y_test, y_pred, zero_division=0)
        f1 = f1_score(y_test, y_pred, zero_division=0)

        print(f"   AUC Score: {auc_score:.4f}")
        print(f"   Accuracy:  {accuracy:.4f}")
        print(f"   Precision: {precision:.4f}")
        print(f"   Recall:    {recall:.4f}")
        print(f"   F1 Score:  {f1:.4f}")

        print("✓ Pipeline training completed!")

        return self

    def predict(self, df):
        """
        Make predictions on new data
        """
        # Preprocess data
        processed_data = self.preprocess_data(df, is_training=False)

        # Apply preprocessing
        X_processed = self.preprocessor.transform(processed_data)

        # Apply imputation if needed
        if self.imputer is not None:
            X_processed = self.imputer.transform(X_processed)

        # Apply feature selection
        X_selected = self.feature_selector.transform(X_processed)

        return self.model.predict(X_selected)

    def predict_proba(self, df):
        """
        Get prediction probabilities
        """
        # Preprocess data
        processed_data = self.preprocess_data(df, is_training=False)

        # Apply preprocessing
        X_processed = self.preprocessor.transform(processed_data)

        # Apply imputation if needed
        if self.imputer is not None:
            X_processed = self.imputer.transform(X_processed)

        # Apply feature selection
        X_selected = self.feature_selector.transform(X_processed)

        return self.model.predict_proba(X_selected)

    def save_model(self, filepath):
        """
        Save the trained pipeline
        """
        with open(filepath, 'wb') as f:
            pickle.dump(self, f)
        print(f"✓ Model saved to {filepath}")

    @staticmethod
    def load_model(filepath):
        """
        Load a trained pipeline
        """
        with open(filepath, 'rb') as f:
            pipeline = pickle.load(f)
        print(f"✓ Model loaded from {filepath}")
        return pipeline

    

def main():
    """
    Example usage of the fraud detection pipeline
    """
    # Load your data
    df = pd.read_csv("C:/Users/GANESH/Downloads/combined_dataset.csv")  # Replace with your data file

    # Initialize and train the pipeline
    pipeline = FraudDetectionPipeline()

    # Train the model (specify your target column)
    pipeline.fit(df, target_column='FraudIndicator')  # Change target_column as needed

    # Save the trained model
    pipeline.save_model('fraud_detection_model_fixed.pkl')

    # Example of making predictions
    # new_data = pd.read_csv('new_transactions.csv')
    # predictions = pipeline.predict(new_data)
    # probabilities = pipeline.predict_proba(new_data)



if __name__ == "__main__":
    main()
