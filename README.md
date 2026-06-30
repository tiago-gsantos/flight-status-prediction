# Flight Status Prediction

![Video Demonstration](docs/video.gif)

## Project Overview

This repository showcases the final project for the Data Science course at Instituto Superior Técnico (IST).

The objective of this project was to perform a full iteration of the **KDD (Knowledge Discovery in Databases) process** and deploy a **full-stack web application** that uses **machine learning models to predict flight statuses**.

While the original academic project covered two separate datasets, this repository focuses exclusively on the **Flight Status Prediction** pipeline. Comprehensive theoretical profiling, model evaluation conclusions, and all plots from our group project can be found in the accompanying [Final Report](docs/report.pdf) (includes both datasets).


## Repository Structure
- `data/`: Contains the datasets (ignored by git, see below).
- `docs/`: Original project description and the final report.
- `notebooks/`: Jupyter Notebooks used to perform the KDD process and ML model training.
  - `01_data_profiling.ipynb`: Data profiling across multiple perspectives (data dimensionallity, distribution, granularity and sparsity).
  - `02_data_augmentation_*.ipynb`: Code to generate the auxiliary datasets.
  - `03_data_preparation_and_evaluation.ipynb`: The end-to-end preprocessing KDD pipeline evaluated with KNN and Naive Bayes.
  - `04_modeling_*.ipynb`: Exhaustive model training and evaluation.
- `src/`: Core Python utilities and the machine learning pipeline script (`pipeline.py`).
- `deployment/`: A FastAPI backend and React/Vite frontend for the deployment.

## Getting the Data
Due to size limits, the `data/` folder is ignored in version control.
- Classification Dataset: [Flight Status Prediction on Kaggle](https://www.kaggle.com/datasets/robikscube/flight-delay-dataset-20182022)

Please place `Combined_Flights_2022.csv` and any related CSV files into the `data/` directory.

## Architecture Diagram
![Architecture Diagram](docs/deployment-arquitecture-diagram.jpg)


## Environment Setup
Since this repository covers both data science experimentation and full-stack deployment, there are two separate Python environments depending on what you want to run.

1. **Create and activate a virtual environment (Recommended):**
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate  # On Windows use: .venv\Scripts\activate
   ```
2. **Install dependencies:**
   - **For running the Jupyter Notebooks:**
     ```bash
     pip install -r requirements.txt
     ```
   - **For running the FastAPI Backend Server:**
     ```bash
     pip install -r deployment/server/requirements.txt
     ```

## Running the Application

### Prerequisites
- **Python 3.8+** (with dependencies installed as described above)
- **Node.js (LTS version recommended)**

1. Open a terminal in the `deployment/` directory.
2. Run the setup script to install dependencies:
   ```bash
   ./setup_app.sh
   ```
3. Start the application:
   ```bash
   ./start_app.sh
   ```
   - Frontend will run on: `http://localhost:5173`
   - Backend API docs: `http://localhost:8000/docs`

*(Note: To stop the application, simply press `Ctrl+C` in the terminal).*

---

### Made with:
- [Eduardo Cardoso](https://github.com/eduardopalricas33)
- [Martim Rito](https://github.com/Martim-Rito)
- [André Santos](https://github.com/AndreSantos04)
