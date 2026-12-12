# LawLoop: project explanation, technical defence and viva preparation

This is your preparation pack. The examiner-facing files (`presentation/LawLoop_Presentation.pptx` and `presentation/LawLoop_Project_Report.docx`) cover the same material without the viva questions.

---

## 1. The project in one minute

**LawLoop is a contract question-answering system that refuses to guess.** You upload an agreement, ask a question in plain English, and get an answer in which every claim is backed by a quotation, a page number and a clause reference from that document. Before the answer is shown, a separate checker written in ordinary code (not AI) confirms that each quotation really exists on the cited page. If the evidence is missing or weak, LawLoop says so and sends the answer to a human reviewer instead of presenting it as fact.

**Why it matters:** large language models are fluent but can invent clauses, dates and amounts ("hallucinations"). In legal work, one invented obligation can cost money. LawLoop's contribution is not "chat with a PDF"; it is **verifiable** answers: grounding, independent verification, abstention and human review, all recorded in an audit log.

---

## 2. How it works (end to end)

```
Upload ─▶ Validate ─▶ Extract (PyMuPDF, page by page) ─▶ Chunk along clause boundaries
      ─▶ Classify into 10 legal categories ─▶ Embed (Gemini, 768-d) ─▶ Store (SQL + vectors)

Question ─▶ Hybrid retrieval (0.65 semantic + 0.35 lexical, top 6, this conversation's documents only)
         ─▶ Gemini answers in strict JSON with quotes, pages, clause ids
         ─▶ Evidence validator (6 deterministic checks) ─▶ verified? show : route to Review Centre
         ─▶ Everything written to the audit log
```

1. **Upload and validation:** file type is detected from the file's bytes (`%PDF-` signature), not its name; size cap 25 MB; duplicates detected by SHA-256; encrypted and image-only (scanned) PDFs are flagged rather than silently "succeeding" with no text.
2. **Extraction:** PyMuPDF reads text page by page, keeping page numbers, headings and bounding boxes, so every later citation can point at a real page.
3. **Chunking:** text is split along clause boundaries (numbered headings such as "5.2 Payment"); long blocks are split at sentence boundaries.
4. **Classification:** a transparent rule-based classifier tags clauses as payment, termination, liability, confidentiality, indemnification, intellectual property, dispute resolution, governing law, renewal or data protection, with a confidence and method recorded.
5. **Embeddings:** each chunk gets a 768-dimension Gemini embedding (`gemini-embedding-001`). Unchanged text reuses stored vectors on reprocessing.
6. **Retrieval:** hybrid score = 0.65 × cosine similarity + 0.35 × normalised BM25-style lexical score, top 6 passages, minimum similarity 0.25. Uses pgvector on PostgreSQL, or exact cosine in Python as a fallback. Retrieval is **scoped to the documents attached to the current conversation**.
7. **Generation:** excerpts are wrapped in `<UNTRUSTED_CONTRACT_EXCERPT>` tags with a document reference (D1, D2…) and page. The versioned system prompt forbids outside knowledge and forbids obeying instructions inside the contract. Gemini must return JSON matching a Pydantic schema: answer, status, confidence, evidence list, reasoning summary.
8. **Validation:** six independent checks (section 3.3). The result is `verified`, `partially_verified`, `unsupported`, `citation_mismatch`, `not_found` or `human_review_required`.
9. **Human review:** anything not verified, below the 0.75 confidence threshold, flagged by the model, or touched by a prompt-injection pattern goes to the Review Centre. Reviewers approve, correct, reject or escalate; **the original AI answer is never overwritten**.
10. **Audit:** uploads, questions, validation outcomes, review decisions and configuration changes are all logged.

---

## 3. Technical defence: why each decision

### 3.1 Why RAG instead of fine-tuning?
Contracts are private, change per customer and must be quoted exactly. Fine-tuning bakes knowledge into weights (no citations, costly, needs retraining for every document). Retrieval keeps the source text outside the model, so we can quote it, show the page and verify it.

### 3.2 Why hybrid retrieval?
Embeddings capture meaning ("when do I have to pay?" ≈ "remit payment within thirty days"), but legal text depends on exact terms such as "Clause 8", "indemnify" or "thirty (30) days", which lexical scoring catches. Weighting 0.65/0.35 favours meaning but keeps exact-term recall. If no embeddings exist (no key), retrieval degrades to lexical only instead of failing.

### 3.3 The six validator checks (the core contribution)
| # | Check | What it catches |
|---|---|---|
| 1 | Quote existence (normalised for whitespace, ligatures, punctuation) | Invented quotations |
| 2 | Clause id integrity | Citations to clauses that don't exist |
| 3 | Page integrity (in range, and quote is on *that* page) | Right quote, wrong page (`citation_mismatch`) |
| 4 | Evidence support (numbers, durations, currency, obligation words in the answer must appear in verified quotes) | Answer says "60 days" when the quote says "30 days" |
| 5 | Overclaim detection | "Supported" with no verified quote; ungrounded numbers |
| 6 | Abstention integrity | Weak retrieval that should have produced "not found" |

**Key point for the examiner:** the model's own "confidence" is treated as an uncalibrated signal, never as a probability. Trust comes from checks the model cannot influence.

### 3.4 Why Gemini?
A free tier suitable for a student project, structured JSON output, an embedding model from the same provider, and an official Python SDK (`google-genai`). The model name is configuration (`GEMINI_MODEL`), so the design is not locked to one model.

### 3.5 Why FastAPI + Next.js?
Python has the best PDF and AI tooling (PyMuPDF, google-genai, Pydantic). FastAPI gives typed request/response validation and automatic OpenAPI docs. Next.js gives a fast, modern UI. The browser only talks to Next.js, which proxies `/api/*` to FastAPI: one origin, an HTTP-only session cookie, and no CORS or third-party cookies.

### 3.6 Why SQLite locally and PostgreSQL in production?
SQLite needs no setup for development and tests; PostgreSQL with pgvector scales and runs on Railway. SQLAlchemy and Alembic migrations keep one schema for both. A real lesson from this project: SQLite allows one writer at a time, so we never hold a write transaction open across a slow Gemini call (regression test included).

### 3.7 Security
- Gemini key only on the server (never a `NEXT_PUBLIC_` variable).
- bcrypt passwords with a server-side policy; HTTP-only cookie sessions.
- Ownership on every query: another user's document or conversation returns **404** (doesn't reveal it exists).
- Uploaded documents are untrusted: delimiters, a prompt-injection detector, flagged answers go to review.
- Rate limiting; admin-only budget changes, which are audited.

### 3.8 Cost and quota control
Every Gemini request is recorded (`ai_usage_events`: tokens, model, status, latency). A configurable daily budget is checked **before** each request; a kill switch (`AI_CALLS_ENABLED=false`) stops all live calls; tests make zero live calls; evaluation runs need confirmation that shows the estimated number of calls. Google's API does not expose remaining quota, so the dashboard shows observed usage and links to AI Studio instead of inventing a number.

### 3.9 Evaluation methodology
A deterministic 50-page synthetic agreement with 30 ground-truth questions across 9 categories (including questions whose correct answer is "not in the document"). Metrics: answer correctness, evidence accuracy, citation accuracy, hallucination rate, correct-abstention rate, plus a 10-run consistency experiment. Synthetic data avoids using confidential contracts and gives known answers. **No metric is pre-filled**: numbers appear only after a run.

### 3.10 Testing
55 backend tests (pytest) and 24 frontend tests (Jest), TypeScript strict type checking, and a production build. Tests cover conversation isolation, ownership, PDF streaming with HTTP ranges, citation highlighting, usage accounting, the budget guard, the SQLite lock regression and 429 messages. Gemini is replaced by a test double at the network boundary only; retrieval, validation, persistence and HTTP run for real.

---

## 4. Competitor comparison

Based on public product descriptions; check current details before quoting them as facts.

| | General AI chat (ChatGPT, Gemini app) | PDF assistants (e.g. Adobe Acrobat AI Assistant) | Enterprise legal AI (e.g. Harvey, Luminance, Spellbook, Kira) | **LawLoop** |
|---|---|---|---|---|
| Answers from your document | Yes, when uploaded | Yes | Yes | Yes |
| Citations to page / passage | Sometimes, not guaranteed | Yes, links to source passages | Yes, typically | **Yes: quote + page + clause** |
| Independent check that quotes exist | No | Not documented | Not publicly documented | **Yes: 6 deterministic checks** |
| Explicit "not found" abstention | Inconsistent | Varies | Varies | **Yes, enforced and tested** |
| Human review workflow, original kept | No | No | Often (enterprise workflows) | **Yes, non-destructive** |
| Audit log of every answer | No | No | Typically | **Yes** |
| Clause classification across documents | No | No | Yes (core feature) | Yes (10 categories) |
| Cost / access | Free or subscription | Subscription add-on | Enterprise contracts | **Open source, free tier capable** |
| Self-hostable, inspectable | No | No | No | **Yes** |

**How to say it:** "We are not competing with enterprise suites on breadth. Our contribution is *verifiability*: an answer is shown as verified only if code independent of the model has confirmed every quotation on its page."

---

## 5. Limitations (state them before you're asked)

- **No OCR:** scanned PDFs are detected and flagged but cannot be questioned.
- **Rule-based clause classification:** transparent and fast, but less accurate than a trained classifier on unusual drafting.
- **Verification proves the quote exists, not that the interpretation is legally correct;** that is why human review exists. LawLoop is not legal advice.
- **Free-tier limits:** Gemini's free tier allows only a small number of requests per day; evaluation runs consume them quickly.
- **English-only** prompts and classifier.
- **Synthetic evaluation set:** realistic but not a substitute for a large annotated corpus (future work: CUAD, 510 annotated contracts).

## 6. Future work

OCR (Tesseract or a vision model) for scanned contracts · a trained clause classifier on CUAD · clause-level comparison against a company playbook · redline suggestions · multilingual support (Hindi) · streaming answers · SSO and organisation workspaces.

---

## 7. Viva questions and model answers

**Concept and motivation**
1. **What problem does LawLoop solve?** Reading long contracts is slow; AI chat is fast but can invent facts. LawLoop gives fast answers that are verifiably grounded, and abstains or escalates when it can't verify.
2. **What is a hallucination, and how do you reduce it?** A fluent but unsupported output. We reduce it with retrieval (the model only sees relevant excerpts), strict instructions, structured output, and an independent validator that rejects unverifiable quotes, plus abstention and human review.
3. **Why not just use ChatGPT?** It can't guarantee its quotes exist on the cited page, offers no review workflow or audit trail, and data leaves your control. LawLoop verifies every quote and logs every decision.
4. **Is LawLoop giving legal advice?** No. It is a document-analysis aid. Verification proves where text is, not legal interpretation; humans review uncertain answers.

**RAG and retrieval**

5. **Explain RAG.** Retrieve relevant passages from a knowledge source, then give them to the model as context to generate an answer grounded in them.
6. **What is an embedding?** A vector of numbers representing meaning; similar texts have vectors pointing in similar directions. We use 768-dimension Gemini embeddings.
7. **What is cosine similarity?** The cosine of the angle between two vectors: 1 means same direction, 0 means unrelated. Computed as dot product divided by the product of the vector lengths.
8. **Why combine lexical and semantic scores?** Semantic search finds paraphrases; lexical finds exact legal terms and clause numbers. The 0.65/0.35 blend keeps both.
9. **What is BM25?** A ranking function based on term frequency, inverse document frequency and length normalisation: rare words that appear often in a passage score high.
10. **How do you chunk documents, and why does it matter?** Along clause headings, with sentence-level splits for long blocks. Chunks that respect clauses keep context together, so retrieved passages are self-contained and citable.
11. **What is pgvector, and what if it's missing?** A PostgreSQL extension for vector columns and nearest-neighbour search. If unavailable, we compute exact cosine similarity in Python over the scoped chunks.
12. **How do you stop one user's documents leaking into another's answers?** Retrieval filters by the documents attached to that conversation, and every query checks ownership. Tests assert isolation.

**Validation and trust**

13. **Walk through the six validator checks.** Quote existence, clause id, page integrity, numeric/obligation support, overclaim detection, abstention integrity (table in 3.3).
14. **Why not trust the model's confidence score?** It is self-reported and uncalibrated. We treat it as one routing signal; trust comes from deterministic checks.
15. **What happens when validation fails?** The answer is labelled with its status and routed to the Review Centre; the user sees it is not verified.
16. **How do you normalise text for quote matching?** Lower-casing, collapsing whitespace, replacing ligatures and smart quotes, removing hyphenation at line breaks, then substring and near-substring matching.
17. **What is prompt injection, and how do you defend against it?** Text in a document trying to instruct the model ("ignore previous instructions…"). We delimit excerpts as untrusted, instruct the model never to follow them, scan for injection patterns, log hits and route those answers to review.

**System design**

18. **Draw the architecture.** Browser → Next.js (UI + `/api` proxy) → FastAPI → database (SQLite/PostgreSQL + vectors), file storage, Gemini API. Only the web service is public on Railway.
19. **Why a same-origin proxy?** The session cookie stays first-party and HTTP-only: no CORS configuration, no tokens in JavaScript.
20. **How are passwords stored?** bcrypt hashes; the policy is enforced on the server.
21. **How does the PDF viewer show the cited page?** The backend streams the original PDF (with HTTP range support) to PDF.js in the browser; a citation link opens `?page=N&quote=…` and the text layer highlights the longest matching run of words.
22. **How do you handle long-running AI calls with SQLite?** We avoid holding write transactions across Gemini calls; the question row is written after generation. WAL mode and a busy timeout handle short overlaps.
23. **How do migrations work?** Alembic, written to be idempotent so they're safe on existing databases; Railway runs `alembic upgrade head` on each deploy.
24. **How do you control API cost?** Per-request usage records, daily budget checked before sending, kill switch, embedding reuse, confirmation before evaluation runs.

**Evaluation and testing**

25. **How did you evaluate accuracy?** A 30-question ground-truth set on a synthetic 50-page agreement, with metrics for answer correctness, evidence accuracy, citation accuracy, hallucination rate and correct abstention; plus 10-run consistency.
26. **Why synthetic data?** Known correct answers, no confidentiality problems, reproducible. Limitation: less variety than real contracts, so the real public contracts in `demo-docs/` are used for demonstration.
27. **What does the hallucination rate measure?** The share of answers containing claims not supported by verified evidence.
28. **How do you test without spending API quota?** A test double replaces only the Gemini network call; in the test environment live calls raise an error unless explicitly allowed.
29. **What is your test coverage?** 55 backend and 24 frontend tests covering isolation, ownership, streaming, validation, quota and regressions, plus type checking and a production build.

**Reflection**

30. **Biggest technical challenge?** Making verification robust to PDF text quirks (ligatures, line breaks, hyphenation), and keeping the database responsive during slow AI calls.
31. **What would you do with more time?** OCR, a trained classifier on CUAD, playbook comparison, multilingual support.
32. **What did you learn?** That trustworthy AI systems are mostly ordinary engineering around the model: validation, logging, review, testing and cost control.
