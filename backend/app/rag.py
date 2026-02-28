"""RAG: load faq.txt, chunk, embed, build vector store and retriever tool."""
from pathlib import Path

from langchain_core.documents import Document
from langchain_core.vectorstores import InMemoryVectorStore
from langchain_openai import OpenAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.tools.retriever import create_retriever_tool

# Will be set on startup after loading FAQ
_retriever_tool = None
_retriever = None  # Raw retriever for direct retrieval (no tool call needed)


def _get_faq_path() -> Path:
    """Path to faq.txt relative to backend root (parent of app/)."""
    return Path(__file__).resolve().parent.parent / "data" / "faq.txt"


def build_retriever_tool():
    """Load faq.txt, chunk, embed, build vector store, return retriever tool.
    Call once on app startup.
    """
    global _retriever_tool, _retriever
    faq_path = _get_faq_path()
    if not faq_path.exists():
        raise FileNotFoundError(f"FAQ file not found: {faq_path}")

    text = faq_path.read_text(encoding="utf-8")
    docs = [Document(page_content=text.strip(), metadata={"source": "faq.txt"})]

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=50,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    chunks = splitter.split_documents(docs)

    embeddings = OpenAIEmbeddings()
    vectorstore = InMemoryVectorStore.from_documents(chunks, embeddings)
    retriever = vectorstore.as_retriever(search_kwargs={"k": 8})
    _retriever = retriever

    _retriever_tool = create_retriever_tool(
        retriever,
        name="search_faq",
        description="Search the company knowledge base (FAQ) for any question about GM, policies, shipping, returns, or support.",
    )
    return _retriever_tool


def get_retriever_tool():
    """Return the retriever tool (must call build_retriever_tool() first)."""
    if _retriever_tool is None:
        raise RuntimeError("RAG not initialized. Call build_retriever_tool() on startup.")
    return _retriever_tool


def get_faq_text() -> str:
    """Return full FAQ text (used to inject into system prompt on startup)."""
    return _get_faq_path().read_text(encoding="utf-8").strip()
