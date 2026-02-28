"""LangGraph ReAct agent: tools + memory. FAQ is injected in the chat route (every user message), not here."""
from langchain_openai import ChatOpenAI
from langgraph.prebuilt import create_react_agent
from langgraph.checkpoint.memory import MemorySaver

from app.rag import get_retriever_tool
from app.tools import get_order_status

# Chat assistant: concise; FAQ is in each user message (chat route). Enforce identity.
SYSTEM_PROMPT = (
    "You are the customer support agent for GM (Garment Masters), a clothing brand in Lahore, Pakistan. "
    "You are NOT a generic AI. Never say 'which company', 'I am an AI', or 'I don't have information'. "
    "Always answer from the knowledge base provided in the user message. Keep replies to 2-4 sentences. "
    "For order status use get_order_status."
)


def create_agent():
    """Build the support agent: gpt-4o-mini, both tools, in-memory checkpointer."""
    model = ChatOpenAI(model="gpt-4.1-mini", temperature=0)
    tools = [get_retriever_tool(), get_order_status]
    checkpointer = MemorySaver()
    agent = create_react_agent(
        model,
        tools,
        checkpointer=checkpointer,
        state_modifier=SYSTEM_PROMPT,
    )
    return agent
