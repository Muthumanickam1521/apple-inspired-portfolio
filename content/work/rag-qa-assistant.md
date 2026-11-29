---
role: Creator & ML Engineer
timeline: Personal project
team: Solo build
---

## The problem

Financial documents such as credit card statements have dense, inconsistent layouts that make it tedious to verify charges or locate specific details manually. I set out to build a Retrieval-Augmented Generation (RAG) QA assistant where users can upload financial PDFs and query them in plain English for instant clarity.

## My role

I architected and shipped the complete RAG pipeline and interactive Streamlit interface using LlamaIndex, Gemini 2.0 Flash, LangChain, and Pinecone.

- **GitHub:** [Muthumanickam1521/RAG-QA-Assistant](https://github.com/Muthumanickam1521/RAG-QA-Assistant)
- **Technical Blog:** [From Data Chaos to Calm: A RAG QA Assistant with LlamaIndex + Gemini 2.0 Flash](https://medium.com/data-and-beyond/from-data-chaos-to-calm-a-rag-qa-assistant-with-llamaindex-gemini-2-0-flash-ac0a709ba2eb)

## Key decisions

- **Eliminating hallucinations from intrinsic LLM knowledge.** Tightened semantic chunk splitting by raising `break_point_threshold` from `0.80` to `0.90`, and expanded retrieval recall by increasing `top-k` from `3` to `20`.
- **Professional, concise response tone.** Refined system prompts so the assistant responds like a finance professional with crisp bullet points rather than verbose filler ("Based on the information..."), lowering token usage and API cost.
- **Indexing and code-path optimization.** Restructured document indexing and query logic to reduce end-to-end latency.

## Outcome

Delivered an everyday usable financial QA chatbot and cut question-answer latency from **30 seconds down to 20 seconds**. Next iterations focus on scaling to hundreds of multi-document collections using LlamaIndex production RAG patterns and further lowering response latency.
