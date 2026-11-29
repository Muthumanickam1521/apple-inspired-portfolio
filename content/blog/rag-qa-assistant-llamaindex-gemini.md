---
title: "From Data Chaos to Calm: A RAG QA Assistant with LlamaIndex + Gemini 2.0 Flash"
date: 2025-04-15
summary: Building a financial document QA assistant with LlamaIndex, Gemini 2.0 Flash, and Pinecone—tackling hallucinations, tone, token cost, and latency.
---

Financial documents like credit card statements are packed with tables, footnotes, and inconsistent formatting. In this technical write-up, I walk through building a Retrieval-Augmented Generation (RAG) QA assistant using **LlamaIndex**, **Gemini 2.0 Flash**, **LangChain**, **Pinecone**, and **Streamlit**.

## Key highlights

- **Grounding answers in retrieved context:** Raised `break_point_threshold` from `0.80` to `0.90` for cleaner semantic splits and increased `top-k` from `3` to `20` to prevent the LLM from hallucinating with intrinsic knowledge.
- **Crisp, cost-effective responses:** Tuned prompt instructions for a concise finance-professional tone, eliminating filler text and reducing token usage.
- **Faster turnaround:** Restructured indexing and query logic to drop response time from 30 seconds to 20 seconds.

Read the full article on Medium: [From Data Chaos to Calm: A RAG QA Assistant with LlamaIndex + Gemini 2.0 Flash](https://medium.com/data-and-beyond/from-data-chaos-to-calm-a-rag-qa-assistant-with-llamaindex-gemini-2-0-flash-ac0a709ba2eb)

Explore the source code on GitHub: [Muthumanickam1521/RAG-QA-Assistant](https://github.com/Muthumanickam1521/RAG-QA-Assistant)
