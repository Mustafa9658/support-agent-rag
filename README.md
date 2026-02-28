# AI Support Agent

An AI customer support widget with RAG (FAQ/policies), order status lookup, and conversation memory. Built with Python (FastAPI), LangGraph, and React.

## Features

- **RAG**: Company policies in `backend/data/faq.txt` are chunked, embedded with OpenAI, and stored in an **in-memory** vector store (no disk DB). The agent uses a retriever tool to answer policy questions.
- **Order status**: Custom tool `get_order_status` with mock order data in `backend/app/tools.py` (no external API). Ask e.g. "Where is order #1001?"
- **Chat memory**: Conversation context is kept per session via `thread_id` and LangGraph's checkpointer.
- **Streaming**: Responses stream to the frontend (SSE) for a ChatGPT-like experience.

## Prerequisites

- Python 3.11+
- Node.js 18+
- OpenAI API key

## Setup

### 1. Clone and enter project

```bash
cd assement
```

### 2. Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file in the project root (or in `backend/`):

```bash
# From project root
cp .env.example .env
# Edit .env and set OPENAI_API_KEY=sk-...
```

### 3. Frontend

```bash
cd frontend
npm install
```

### 4. Run

**Terminal 1 – Backend**

```bash
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Terminal 2 – Frontend**

```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The frontend proxies `/chat` to the backend.

### Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | Yes | OpenAI API key (model: gpt-4o-mini). |
| `VITE_API_URL` | No | Backend URL for the frontend (default: use Vite proxy). |

See [.env.example](.env.example).

## Docker (optional)

From the project root:

```bash
docker-compose up --build
```

- Backend: http://localhost:8000  
- Frontend: http://localhost:5173  

Ensure a `.env` with `OPENAI_API_KEY` is present (or pass it to `docker-compose`).

### FAQ / data changes and embeddings

- **Do FAQ or order data changes require re-running Docker?**  
  **Restart yes; full rebuild no** (if you use the mounted volume).  
  - `backend/data` is mounted into the backend container, so edits to `faq.txt` on your machine are visible inside the container.  
  - The app builds the FAQ embeddings **only on startup** (in `main.py` lifespan). So after you change `faq.txt` or the mock orders in `tools.py`, **restart the backend container** so it reloads and re-embeds:  
    `docker-compose restart backend`  
  - If you **don’t** use the volume (e.g. you remove the `volumes` section), then the container uses the file baked into the image. In that case you must **rebuild and restart**:  
    `docker-compose up --build -d backend`

- **Is the FAQ embedded, and where is it stored?**  
  **Yes.** On startup, the backend reads `faq.txt`, chunks it, calls **OpenAI Embeddings API** to get vectors, and stores them in an **in-memory vector store** (`InMemoryVectorStore` in `app/rag.py`). Nothing is written to disk; when the backend process (or container) stops, the embeddings are gone. On the next start, it reads `faq.txt` again and rebuilds the embeddings.

## Project structure

```
assement/
├── backend/
│   ├── app/
│   │   ├── main.py       # FastAPI app, lifespan
│   │   ├── agent.py      # LangGraph ReAct agent
│   │   ├── rag.py        # FAQ load, chunk, embed, retriever tool
│   │   ├── tools.py      # get_order_status (mock)
│   │   └── routes/chat.py
│   ├── data/faq.txt
│   └── requirements.txt
├── frontend/             # React + Vite
├── .env.example
└── README.md
```

## Try it (GM clothing brand example)

- "Tell me about GM" or "What is your return policy?"
- "Where is order #1001?" or "Check order 123"
- "My order number is 456." then "What is its status?"
