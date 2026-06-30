import joblib
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import MinMaxScaler
from sklearn.decomposition import PCA
from pipeline_transformers import FeatureSelector, CustomEncoder


def create_and_save_pipeline():
    airport_df = pd.read_csv('../data/airport-codes-clean.csv')
    state_df = pd.read_csv('../data/state-pop-gdp.csv')
    tail_number_df = pd.read_csv('../data/tail-number-clean.csv')

    pipeline = Pipeline(steps=[
        ('feature_selection', FeatureSelector()),
        ('custom_encoding', CustomEncoder(airport_df=airport_df, state_df=state_df, tail_number_df=tail_number_df)),
        ('imputer', SimpleImputer(strategy='constant', fill_value=-1)),
        ('scaler', MinMaxScaler()),
        ('pca', PCA(n_components=0.95, random_state=42))
    ])

    flights_df = pd.read_csv('../data/Combined_Flights_2022.csv', na_values="", sep=",", decimal=".")

    train_df, _ = train_test_split(
        flights_df, 
        train_size=0.7,
        stratify=flights_df["Cancelled"], 
        random_state=1
    )

    pipeline.fit(train_df.drop(columns="Cancelled"))

    # Export
    filename = '../deployment/server/prediction_objects/pipeline.joblib'
    joblib.dump(pipeline, filename)
    print(f"✅ Pipeline successfully saved to {filename}")


if __name__ == "__main__":
    create_and_save_pipeline()

