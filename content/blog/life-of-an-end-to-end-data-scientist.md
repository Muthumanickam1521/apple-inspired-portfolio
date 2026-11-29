---
title: Life of an End-To-End Data Scientist
date: 2025-01-20
summary: The high-level workflow of an end-to-end data scientist—from raw dataset verification and preprocessing to Optuna tuning and production deployment.
---

The following steps capture the high-level workflow of an end-to-end data scientist. In practice, the work is never strictly linear—it involves continuous experimentation and constant learning.

## 1. Data Collection & Verification

Gather datasets from multiple sources and verify formats, schemas, and compatibility before merging.

## 2. Data Preprocessing

- Remove duplicates and handle missing values.
- Analyze target distributions: range, skewness, outliers, and distribution type.
- Normalize features (`X`) and transform targets (`y`).
- Detect and remove outliers.

## 3. Feature Selection & Engineering

Apply statistical techniques (variance thresholds, ANOVA, RFE, correlation filtering) to retain high-signal descriptors.

## 4. Baseline Modeling

Train quick baseline models to estimate variability, signal strength, and overall feasibility.

## 5. Model Building

Implement regression and classification algorithms and evaluate rigorously using RMSE for regression and F1-score / AUC for classification.

## 6. Model Optimization

Perform hyperparameter tuning with **Optuna** and **GridSearchCV**, selecting the best model through k-fold cross-validation.

## 7. Validation & Deployment

Validate on unseen datasets, review results with domain experts, and deploy into production as part of internal software or deliver to clients as a reusable package.
