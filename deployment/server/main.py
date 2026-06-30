import random
import pandas as pd
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
import io
import joblib
import json
import os
from contextlib import asynccontextmanager
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
from pipeline_transformers import FeatureSelector, CustomEncoder

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load Config
    base_path = "prediction_objects"
    config_path = os.path.join(base_path, "config.json")
    
    try:
        if not os.path.exists(config_path):
            raise FileNotFoundError(f"Configuration file not found at {config_path}")

        with open(config_path, "r") as f:
            config = json.load(f)
        
        app.state.models_config = config
        
        # Load Pipeline
        pipeline_file = config["pipeline"]["file"]
        pipeline_path = os.path.join(base_path, pipeline_file)
        
        if not os.path.exists(pipeline_path):
            raise FileNotFoundError(f"Pipeline file not found at {pipeline_path}")

        app.state.pipeline = joblib.load(pipeline_path)
        print(f"Loaded pipeline from {pipeline_path}")

        # Load Models
        app.state.loaded_models = {}
        for model_info in config["models"]:
            model_file = model_info["file"]
            model_path = os.path.join(base_path, model_file)
            
            if not os.path.exists(model_path):
                raise FileNotFoundError(f"Model file '{model_info['name']}' not found at {model_path}")

            model = joblib.load(model_path)
            app.state.loaded_models[model_info["id"]] = model
            print(f"Loaded model {model_info['name']} from {model_path}")

    except Exception as e:
        print(f"Error during startup: {e}")
        raise e

    yield
    # Clean up resources
    app.state.loaded_models.clear()

app = FastAPI(title="Flight Status Prediction API", lifespan=lifespan)

# CORS Setup - Allow requests from localhost:5173 (Vite default)
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Data Models ---

class FlightFeatures(BaseModel):
    model_name: str
    Quarter: int
    Month: int
    DayofMonth: int
    DayOfWeek: int
    CRSDepTime: int
    CRSArrTime: int
    CRSElapsedTime: float
    DepTimeBlk: str
    ArrTimeBlk: str
    Origin: str
    OriginCityName: str
    OriginState: str
    Dest: str
    DestCityName: str
    DestState: str
    Marketing_Airline_Network: str
    Operating_Airline: str
    Flight_Number_Operating_Airline: str
    Tail_Number: str

class PredictionResponse(BaseModel):
    status: str

class ModelMetrics(BaseModel):
    model_name: str
    accuracy: float
    precision: float
    recall: float
    f1_score: float

# --- Endpoints ---

@app.get("/api/models")
async def get_models():
    """
    Returns the list of available models from the configuration.
    """
    if hasattr(app.state, "models_config"):
        # Exclude 'file' attribute from response
        return [{k: v for k, v in m.items() if k != "file"} for m in app.state.models_config["models"]]
    return []

@app.post("/api/predict-single", response_model=PredictionResponse)
async def predict_single(features: FlightFeatures):
    """
    Accepts flight features and returns a prediction based on the selected model.
    """
    try:
        # Select the model
        model_id = features.model_name
        if model_id not in app.state.loaded_models:
            raise HTTPException(status_code=400, detail=f"Model '{model_id}' not found.")

        model = app.state.loaded_models[model_id]

        # Convert features to DataFrame (excluding model_name)
        feature_dict = features.dict(exclude={"model_name"})
        df = pd.DataFrame([feature_dict])

        # Enforce column order expected by the pipeline
        ordered_cols = [
            'CRSDepTime', 'CRSElapsedTime', 'Quarter', 'Month', 'DayofMonth', 'DayOfWeek',
            'Flight_Number_Operating_Airline', 'CRSArrTime',
            'Origin', 'Dest', 'Marketing_Airline_Network', 'Operating_Airline', 'Tail_Number', 'OriginCityName',
            'OriginState', 'DestCityName', 'DestState', 'DepTimeBlk', 'ArrTimeBlk'
        ]
        df = df[ordered_cols]

        # Transform features
        processed_x = app.state.pipeline.transform(df)

        # Predict
        prediction = model.predict(processed_x)[0]

        # Map prediction to status
        status = "On Time" if prediction == 1 else "Cancelled"

        return PredictionResponse(status=status)

    except HTTPException as he:
        raise he
    except Exception as e:
        # In case of any error in pipeline or prediction
        print(f"Prediction error: {e}")
        raise HTTPException(status_code=400, detail=f"Prediction failed: {str(e)}")

@app.post("/api/evaluate-models", response_model=list[ModelMetrics])
async def evaluate_models(model_name: list[str] = Form(...), file: UploadFile = File(...)):
    """
    Accepts a CSV file and a list of model names, runs the pipeline, and returns evaluation metrics for each.
    """
    results = []
    
    # Read the uploaded CSV file once
    contents = await file.read()
    if not contents:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")
            
    try:
        df = pd.read_csv(io.BytesIO(contents))
    except Exception:
            raise HTTPException(status_code=400, detail="Uploaded file is not a valid CSV.")
    
    # Check if 'Cancelled' column exists
    if 'Cancelled' not in df.columns:
        raise HTTPException(status_code=400, detail="CSV file must contain a 'Cancelled' column.")

    # Separate features and labels
    y_true = df['Cancelled']
    X_raw = df.drop(columns=['Cancelled'])
    
    # Enforce column order expected by the pipeline
    ordered_cols = [
        'CRSDepTime', 'CRSElapsedTime', 'Quarter', 'Month', 'DayofMonth', 'DayOfWeek',
        'Flight_Number_Operating_Airline', 'CRSArrTime',
        'Origin', 'Dest', 'Marketing_Airline_Network', 'Operating_Airline', 'Tail_Number', 'OriginCityName',
        'OriginState', 'DestCityName', 'DestState', 'DepTimeBlk', 'ArrTimeBlk'
    ]
    
    # Validate columns
    missing = [col for col in ordered_cols if col not in X_raw.columns]
    if missing:
            raise HTTPException(status_code=400, detail=f"Missing columns in CSV: {', '.join(missing)}")
            
    ordered_X = X_raw[ordered_cols]

    try:
        processed_X = app.state.pipeline.transform(ordered_X)
    except Exception as e:
         raise HTTPException(status_code=500, detail=f"Pipeline transformation failed: {str(e)}")

    for m_name in model_name:
        try:
            if m_name not in app.state.loaded_models:
                raise HTTPException(status_code=400, detail=f"Model '{m_name}' not found.")
            
            model = app.state.loaded_models[m_name]
            
            # Predict
            y_pred = model.predict(processed_X)

            # Calculate metrics
            accuracy = accuracy_score(y_true, y_pred)
            precision = precision_score(y_true, y_pred, zero_division=0)
            recall = recall_score(y_true, y_pred, zero_division=0)
            f1 = f1_score(y_true, y_pred, zero_division=0)

            results.append(ModelMetrics(
                model_name=m_name,
                accuracy=round(float(accuracy), 2),
                precision=round(float(precision), 2),
                recall=round(float(recall), 2),
                f1_score=round(float(f1), 2)
            ))
        except HTTPException as he:
             raise he
        except Exception as e:
            print(f"Error evaluating {m_name}: {e}")
            raise HTTPException(status_code=500, detail=f"Evaluation failed for {m_name}: {str(e)}")

    return results

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
