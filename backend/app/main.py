"""FastAPI app: lifespan loads RAG + agent; CORS; /chat route."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.rag import build_retriever_tool, get_faq_text
from app.agent import create_agent
from app.routes.chat import router as chat_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """On startup: build RAG, load FAQ text, create agent. Store on app.state."""
    build_retriever_tool()
    app.state.faq_text = get_faq_text()  # Inject into every request so LLM always sees it
    app.state.agent = create_agent()
    yield
    # Shutdown: nothing to close for in-memory stores


app = FastAPI(title="AI Support Agent", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat_router)
