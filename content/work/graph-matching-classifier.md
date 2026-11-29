---
role: Machine Learning Engineer
timeline: Client-facing FTE project
team: Syngene International
---

## The problem

A client-facing FTE engagement required reliably comparing sample graphs against reference graphs to determine match or no-match outcomes. Manual inspection was slow and error-prone, and teams needed a dependable, repeatable way to ingest raw graph files and produce decisions.

## My role

I designed the mathematical classification model and engineered an end-to-end pipeline that reads raw graph files, extracts and processes relevant representations, and outputs match/no-match predictions for straightforward usability.

## Key decisions

- **Mathematically grounded modeling.** Grounded the classifier in statistical reasoning and applied mathematics rather than an opaque black box so decision boundaries remained interpretable and auditable.
- **High-sensitivity and high-specificity balance.** Tuned the evaluation and decision thresholds to keep both false negatives and false positives tightly bounded.
- **Usable file-to-prediction pipeline.** Automated reading, preprocessing, and inference directly from graph files so domain users could run predictions with minimal friction.

## Outcome

Achieved **95%+ recall** and **92%+ specificity** on sample-vs-reference graph classification, delivered as a clean end-to-end pipeline ready for client use.
