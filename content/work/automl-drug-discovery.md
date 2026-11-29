---
role: Machine Learning Engineer
timeline: Production internal platform
team: Syngene International · 30+ internal scientists
---

## The problem

AI in drug discovery helps predict how a candidate molecule will behave—whether it is safe or effective—directly from its chemical structure. Scientists needed an accessible way to run predictive modeling on messy molecular datasets without spending days manually cleaning data, engineering descriptors, training algorithms, and tuning hyperparameters.

## My role

I designed and built a modular, 4,000+ line Human-in-the-Loop (HITL) AutoML pipeline that automates preprocessing, RDKit feature generation, feature selection, dimensionality reduction, model training, Bayesian hyperparameter tuning, and deployment. *(Source code is proprietary to my employer.)*

## Key decisions

- **End-to-end parallelized workflow.** Given a molecular dataset, the pipeline runs preprocessing (`pandas`, `NumPy`, `SciPy`, `category_encoders`), descriptor generation (`RDKit`), dimensionality reduction (`t-SNE`/`UMAP`), model training (`scikit-learn`, `LightGBM`, custom `PyTorch` architectures), and tuning (`Optuna`, `GridSearchCV`) in parallel.
- **Regression, classification, and multi-label support.** Automatically selects the best candidate using RMSE for regression and F1 score / AUC for classification, then fine-tunes the winning model without manual intervention.
- **Asynchronous job execution and observability.** Built with `FastAPI`, `AsyncIO`, and MongoDB (`pymongo` / `motor`) to run concurrent training, tuning, and prediction jobs with structured logging, progress tracking, email notifications, and Blue-Green deployment.

## Outcome

- **95%+ reduction in model-building time**, cutting experimentation from days to hours for **30+ internal scientists**.
- **8% average performance lift** across regression and classification tasks from automated feature engineering.
- **11% average performance lift** using Optuna Bayesian optimization (validated across 200 dataset runs), helping scientists screen unpromising drug molecules early and accelerate discovery timelines.
